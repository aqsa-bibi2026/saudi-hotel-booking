import {
  FileText,
  Image as ImageIcon,
  Images,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import useAuth from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";

const HOTEL_FIELDS = `
  id,
  owner_id,
  hotel_name,
  logo_url,
  cover_image_url,
  business_license_path,
  identity_document_path,
  status
`;

export default function MediaPage() {
  const { user, profile } = useAuth();

  const [hotel, setHotel] = useState(null);
  const [gallery, setGallery] = useState([]);

  const [loading, setLoading] = useState(true);

  const [uploading, setUploading] = useState("");
  const [galleryUploading, setGalleryUploading] =
    useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    if (!supabase || !user?.id) {
      Promise.resolve().then(() => {
        if (cancelled) return;

        setError(
          "Unable to load hotel media."
        );

        setLoading(false);
      });

      return () => {
        cancelled = true;
      };
    }

    async function loadPage() {
      let result;

      if (profile?.hotel_id) {
        result = await supabase
          .from("hotels")
          .select(HOTEL_FIELDS)
          .eq("id", profile.hotel_id)
          .maybeSingle();

        if (result.error || !result.data) {
          result = await supabase
            .from("hotels")
            .select(HOTEL_FIELDS)
            .eq("owner_id", user.id)
            .order("created_at", {
              ascending: false,
            })
            .limit(1)
            .maybeSingle();
        }
      } else {
        result = await supabase
          .from("hotels")
          .select(HOTEL_FIELDS)
          .eq("owner_id", user.id)
          .order("created_at", {
            ascending: false,
          })
          .limit(1)
          .maybeSingle();
      }

      if (cancelled) {
        return;
      }

      if (result?.error) {
        console.error(
          "Hotel media load error:",
          result.error
        );

        setError(
          result.error.message ||
            "Unable to load hotel."
        );

        setLoading(false);
        return;
      }

      if (!result?.data) {
        setError(
          "No hotel is linked with this account."
        );

        setLoading(false);
        return;
      }

      const loadedHotel = result.data;

      const {
        data: galleryData,
        error: galleryError,
      } = await supabase
        .from("hotel_gallery")
        .select(`
          id,
          hotel_id,
          image_url,
          storage_path,
          caption,
          sort_order,
          created_at
        `)
        .eq(
          "hotel_id",
          loadedHotel.id
        )
        .order(
          "created_at",
          {
            ascending: false,
          }
        );

      if (cancelled) return;

      if (galleryError) {
        console.error(
          "Gallery load error:",
          galleryError
        );
      }

      setHotel(
        loadedHotel
      );

      setGallery(
        galleryData || []
      );

      setError("");
      setLoading(false);
    }

    void loadPage();

    return () => {
      cancelled = true;
    };
  }, [
    user?.id,
    profile?.hotel_id,
  ]);

  async function uploadHotelImage(
    event,
    type
  ) {
    const file =
      event.target.files?.[0];

    event.target.value = "";

    if (
      !file ||
      !hotel ||
      !user
    ) {
      return;
    }

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      setError(
        "Please select JPG, PNG or WEBP image."
      );
      return;
    }

    if (
      file.size >
      8 * 1024 * 1024
    ) {
      setError(
        "Image must be smaller than 8 MB."
      );
      return;
    }

    setUploading(type);
    setError("");
    setMessage("");

    const path = createPath(
      user.id,
      hotel.id,
      type,
      file.name
    );

    const {
      error: uploadError,
    } = await supabase.storage
      .from("hotel-media")
      .upload(
        path,
        file,
        {
          cacheControl:
            "3600",

          upsert: false,
        }
      );

    if (uploadError) {
      console.error(
        "Image upload error:",
        uploadError
      );

      setError(
        uploadError.message ||
          "Unable to upload image."
      );

      setUploading("");

      return;
    }

    const {
      data: publicData,
    } = supabase.storage
      .from("hotel-media")
      .getPublicUrl(path);

    const publicUrl =
      publicData.publicUrl;

    const column =
      type === "logo"
        ? "logo_url"
        : "cover_image_url";

    const {
      data,
      error: updateError,
    } = await supabase
      .from("hotels")
      .update({
        [column]:
          publicUrl,
      })
      .eq("id", hotel.id)
      .select(HOTEL_FIELDS)
      .single();

    if (updateError) {
      console.error(
        "Hotel image update error:",
        updateError
      );

      setError(
        updateError.message ||
          "Image uploaded but hotel could not be updated."
      );

      setUploading("");

      return;
    }

    setHotel(data);

    setMessage(
      type === "logo"
        ? "Hotel logo uploaded successfully."
        : "Cover image uploaded successfully."
    );

    setUploading("");
  }

  async function uploadDocument(
    event,
    type
  ) {
    const file =
      event.target.files?.[0];

    event.target.value = "";

    if (
      !file ||
      !hotel ||
      !user
    ) {
      return;
    }

    if (
      ![
        "application/pdf",
        "image/jpeg",
        "image/png",
      ].includes(file.type)
    ) {
      setError(
        "Document must be PDF, JPG or PNG."
      );
      return;
    }

    if (
      file.size >
      10 * 1024 * 1024
    ) {
      setError(
        "Document must be smaller than 10 MB."
      );
      return;
    }

    setUploading(type);
    setError("");
    setMessage("");

    const path = createPath(
      user.id,
      hotel.id,
      type,
      file.name
    );

    const {
      error: uploadError,
    } = await supabase.storage
      .from(
        "hotel-documents"
      )
      .upload(
        path,
        file,
        {
          cacheControl:
            "3600",

          upsert: false,
        }
      );

    if (uploadError) {
      console.error(
        "Document upload error:",
        uploadError
      );

      setError(
        uploadError.message ||
          "Unable to upload document."
      );

      setUploading("");

      return;
    }

    const column =
      type ===
      "business-license"
        ? "business_license_path"
        : "identity_document_path";

    const {
      data,
      error: updateError,
    } = await supabase
      .from("hotels")
      .update({
        [column]: path,
      })
      .eq("id", hotel.id)
      .select(HOTEL_FIELDS)
      .single();

    if (updateError) {
      console.error(
        "Document update error:",
        updateError
      );

      setError(
        updateError.message ||
          "Document uploaded but hotel could not be updated."
      );

      setUploading("");

      return;
    }

    setHotel(data);

    setMessage(
      type ===
        "business-license"
        ? "Business license uploaded successfully."
        : "Identity document uploaded successfully."
    );

    setUploading("");
  }

  async function openDocument(
    path
  ) {
    if (!path) return;

    setError("");

    const {
      data,
      error: signedError,
    } = await supabase.storage
      .from(
        "hotel-documents"
      )
      .createSignedUrl(
        path,
        60
      );

    if (signedError) {
      console.error(
        "Signed URL error:",
        signedError
      );

      setError(
        signedError.message ||
          "Unable to open document."
      );

      return;
    }

    window.open(
      data.signedUrl,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function uploadGallery(
    event
  ) {
    const files =
      Array.from(
        event.target.files || []
      );

    event.target.value = "";

    if (
      files.length === 0 ||
      !hotel ||
      !user
    ) {
      return;
    }

    const invalid =
      files.find(
        (file) =>
          ![
            "image/jpeg",
            "image/png",
            "image/webp",
          ].includes(
            file.type
          ) ||
          file.size >
            8 *
              1024 *
              1024
      );

    if (invalid) {
      setError(
        "Gallery images must be JPG, PNG or WEBP and below 8 MB each."
      );
      return;
    }

    setGalleryUploading(
      true
    );

    setError("");
    setMessage("");

    const newGallery =
      [];

    for (
      const file of files
    ) {
      const path =
        createPath(
          user.id,
          hotel.id,
          "gallery",
          file.name
        );

      const {
        error:
          uploadError,
      } = await supabase.storage
        .from(
          "hotel-media"
        )
        .upload(
          path,
          file,
          {
            cacheControl:
              "3600",

            upsert: false,
          }
        );

      if (uploadError) {
        console.error(
          "Gallery upload error:",
          uploadError
        );

        setError(
          uploadError.message ||
            "One of the gallery images could not be uploaded."
        );

        setGalleryUploading(
          false
        );

        return;
      }

      const {
        data:
          publicData,
      } = supabase.storage
        .from(
          "hotel-media"
        )
        .getPublicUrl(
          path
        );

      const {
        data:
          galleryRow,
        error:
          insertError,
      } = await supabase
        .from(
          "hotel_gallery"
        )
        .insert({
          hotel_id:
            hotel.id,

          image_url:
            publicData.publicUrl,

          storage_path:
            path,

          caption:
            null,
        })
        .select()
        .single();

      if (insertError) {
        console.error(
          "Gallery insert error:",
          insertError
        );

        setError(
          insertError.message ||
            "Gallery database record could not be created."
        );

        setGalleryUploading(
          false
        );

        return;
      }

      newGallery.push(
        galleryRow
      );
    }

    setGallery(
      (current) => [
        ...newGallery,
        ...current,
      ]
    );

    setMessage(
      `${newGallery.length} gallery image(s) uploaded successfully.`
    );

    setGalleryUploading(
      false
    );
  }

  async function deleteGalleryImage(
    image
  ) {
    const confirmed =
      window.confirm(
        "Delete this gallery image?"
      );

    if (!confirmed) {
      return;
    }

    setError("");
    setMessage("");

    const {
      error:
        storageError,
    } = await supabase.storage
      .from("hotel-media")
      .remove([
        image.storage_path,
      ]);

    if (storageError) {
      console.error(
        "Gallery storage delete error:",
        storageError
      );

      setError(
        storageError.message ||
          "Unable to delete gallery image."
      );

      return;
    }

    const {
      error:
        deleteError,
    } = await supabase
      .from(
        "hotel_gallery"
      )
      .delete()
      .eq(
        "id",
        image.id
      );

    if (deleteError) {
      console.error(
        "Gallery delete error:",
        deleteError
      );

      setError(
        deleteError.message ||
          "Unable to remove gallery record."
      );

      return;
    }

    setGallery(
      (current) =>
        current.filter(
          (item) =>
            item.id !==
            image.id
        )
    );

    setMessage(
      "Gallery image deleted."
    );
  }

  if (loading) {
    return (
      <DashboardLayout type="owner">
        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="text-center">
            <Loader2
              size={38}
              className="mx-auto animate-spin"
              style={{
                color:
                  "var(--primary)",
              }}
            />

            <p className="mt-4 text-sm font-extrabold text-gray-400">
              Loading hotel media...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="owner">
      <div className="mx-auto max-w-6xl pb-12">

        <div>
          <p
            className="text-sm font-black uppercase tracking-[0.14em]"
            style={{
              color:
                "var(--primary)",
            }}
          >
            Hotel Management
          </p>

          <h1 className="mt-2 text-3xl font-black text-gray-900">
            Media & Documents
          </h1>

          <p className="mt-2 text-sm font-medium text-gray-500">
            Manage hotel branding, verification documents and gallery images.
          </p>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {message}
          </div>
        )}

        {!hotel ? (
          <div className="mt-7 rounded-[28px] border border-gray-100 bg-white p-10 text-center shadow-sm">
            <p className="font-black text-gray-800">
              No hotel found.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-7 grid gap-6 lg:grid-cols-2">

              <MediaCard
                title="Hotel Logo"
                description="Upload JPG, PNG or WEBP. Maximum 8 MB."
                icon={ImageIcon}
              >
                {hotel.logo_url ? (
                  <img
                    src={
                      hotel.logo_url
                    }
                    alt="Hotel logo"
                    className="h-32 w-32 rounded-2xl border border-gray-100 object-cover"
                  />
                ) : (
                  <EmptyPreview text="No logo uploaded" />
                )}

                <UploadButton
                  accept="image/jpeg,image/png,image/webp"
                  loading={
                    uploading ===
                    "logo"
                  }
                  onChange={(
                    event
                  ) =>
                    uploadHotelImage(
                      event,
                      "logo"
                    )
                  }
                  text="Upload Logo"
                />
              </MediaCard>

              <MediaCard
                title="Cover Image"
                description="Main image displayed on your hotel listing."
                icon={ImageIcon}
              >
                {hotel.cover_image_url ? (
                  <img
                    src={
                      hotel.cover_image_url
                    }
                    alt="Hotel cover"
                    className="h-40 w-full rounded-2xl border border-gray-100 object-cover"
                  />
                ) : (
                  <EmptyPreview text="No cover image uploaded" />
                )}

                <UploadButton
                  accept="image/jpeg,image/png,image/webp"
                  loading={
                    uploading ===
                    "cover"
                  }
                  onChange={(
                    event
                  ) =>
                    uploadHotelImage(
                      event,
                      "cover"
                    )
                  }
                  text="Upload Cover Image"
                />
              </MediaCard>

              <MediaCard
                title="Business License"
                description="Private document. PDF, JPG or PNG up to 10 MB."
                icon={FileText}
              >
                <DocumentStatus
                  uploaded={
                    Boolean(
                      hotel.business_license_path
                    )
                  }
                />

                <div className="flex flex-wrap gap-3">

                  <UploadButton
                    accept="application/pdf,image/jpeg,image/png"
                    loading={
                      uploading ===
                      "business-license"
                    }
                    onChange={(
                      event
                    ) =>
                      uploadDocument(
                        event,
                        "business-license"
                      )
                    }
                    text={
                      hotel.business_license_path
                        ? "Replace License"
                        : "Upload License"
                    }
                  />

                  {hotel.business_license_path && (
                    <button
                      type="button"
                      onClick={() =>
                        openDocument(
                          hotel.business_license_path
                        )
                      }
                      className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700"
                    >
                      View Document
                    </button>
                  )}

                </div>
              </MediaCard>

              <MediaCard
                title="CNIC / Identity Verification"
                description="Private identity document used for verification."
                icon={ShieldCheck}
              >
                <DocumentStatus
                  uploaded={
                    Boolean(
                      hotel.identity_document_path
                    )
                  }
                />

                <div className="flex flex-wrap gap-3">

                  <UploadButton
                    accept="application/pdf,image/jpeg,image/png"
                    loading={
                      uploading ===
                      "identity"
                    }
                    onChange={(
                      event
                    ) =>
                      uploadDocument(
                        event,
                        "identity"
                      )
                    }
                    text={
                      hotel.identity_document_path
                        ? "Replace Identity"
                        : "Upload Identity"
                    }
                  />

                  {hotel.identity_document_path && (
                    <button
                      type="button"
                      onClick={() =>
                        openDocument(
                          hotel.identity_document_path
                        )
                      }
                      className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-extrabold text-gray-700"
                    >
                      View Document
                    </button>
                  )}

                </div>
              </MediaCard>

            </div>

            <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm sm:p-7">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>
                  <div className="flex items-center gap-3">

                    <Images
                      size={23}
                      style={{
                        color:
                          "var(--primary)",
                      }}
                    />

                    <h2 className="text-xl font-black text-gray-900">
                      Hotel Gallery
                    </h2>
                  </div>

                  <p className="mt-2 text-sm font-medium text-gray-400">
                    Upload unlimited hotel gallery images.
                  </p>
                </div>

                <UploadButton
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  loading={
                    galleryUploading
                  }
                  onChange={
                    uploadGallery
                  }
                  text="Add Gallery Images"
                />

              </div>

              {gallery.length === 0 ? (
                <div className="mt-7 rounded-2xl border border-dashed border-gray-200 p-12 text-center">

                  <Images
                    size={38}
                    className="mx-auto text-gray-300"
                  />

                  <p className="mt-4 font-black text-gray-700">
                    No gallery images yet
                  </p>

                </div>
              ) : (
                <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                  {gallery.map(
                    (image) => (
                      <div
                        key={
                          image.id
                        }
                        className="group relative overflow-hidden rounded-2xl border border-gray-100"
                      >

                        <img
                          src={
                            image.image_url
                          }
                          alt="Hotel gallery"
                          className="h-52 w-full object-cover"
                        />

                        <button
                          type="button"
                          title="Delete image"
                          onClick={() =>
                            deleteGalleryImage(
                              image
                            )
                          }
                          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 text-red-600 shadow"
                        >
                          <Trash2
                            size={16}
                          />
                        </button>

                      </div>
                    )
                  )}

                </div>
              )}

            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

function MediaCard({
  title,
  description,
  icon: Icon,
  children,
}) {
  return (
    <section className="rounded-[28px] border border-gray-100 bg-white p-6 shadow-sm">

      <div className="flex items-start gap-4">

        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
          style={{
            color:
              "var(--primary)",

            backgroundColor:
              "var(--primary-soft)",
          }}
        >
          <Icon size={21} />
        </div>

        <div>
          <h2 className="text-lg font-black text-gray-900">
            {title}
          </h2>

          <p className="mt-1 text-xs font-semibold leading-5 text-gray-400">
            {description}
          </p>
        </div>

      </div>

      <div className="mt-6 space-y-5">
        {children}
      </div>

    </section>
  );
}

function UploadButton({
  accept,
  loading,
  onChange,
  text,
  multiple = false,
}) {
  return (
    <label
      className={`primary-btn inline-flex cursor-pointer items-center ${
        loading
          ? "pointer-events-none opacity-60"
          : ""
      }`}
    >

      {loading ? (
        <Loader2
          size={17}
          className="mr-2 animate-spin"
        />
      ) : (
        <Upload
          size={17}
          className="mr-2"
        />
      )}

      {loading
        ? "Uploading..."
        : text}

      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={onChange}
        className="hidden"
      />

    </label>
  );
}

function DocumentStatus({
  uploaded,
}) {
  return (
    <div
      className={`rounded-2xl p-4 text-sm font-extrabold ${
        uploaded
          ? "bg-emerald-50 text-emerald-700"
          : "bg-gray-50 text-gray-500"
      }`}
    >
      {uploaded
        ? "Document uploaded"
        : "No document uploaded"}
    </div>
  );
}

function EmptyPreview({
  text,
}) {
  return (
    <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50">

      <p className="text-sm font-bold text-gray-400">
        {text}
      </p>

    </div>
  );
}

function createPath(
  userId,
  hotelId,
  type,
  fileName
) {
  const extension =
    fileName
      .split(".")
      .pop()
      ?.toLowerCase() ||
    "file";

  return `${userId}/${hotelId}/${type}/${Date.now()}-${crypto.randomUUID()}.${extension}`;
}
