import {
  Images,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { supabase } from "../../lib/supabase";
import useAuth from "../../hooks/useAuth";

const MAX_FILE_SIZE =
  8 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function RoomPhotosModal({
  room,
  hotelId,
  onClose,
}) {
  const { user } = useAuth();

  const inputRef =
    useRef(null);

  const [images, setImages] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [uploading, setUploading] =
    useState(false);

  const [
    deletingId,
    setDeletingId,
  ] = useState(null);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadImages() {
      if (
        !supabase ||
        !room?.id
      ) {
        setLoading(false);
        return;
      }

      const {
        data,
        error: loadError,
      } = await supabase
        .from("room_images")
        .select(`
          id,
          room_id,
          hotel_id,
          image_url,
          storage_path,
          sort_order,
          created_at
        `)
        .eq(
          "room_id",
          room.id
        )
        .order(
          "sort_order",
          {
            ascending: true,
          }
        )
        .order(
          "created_at",
          {
            ascending: true,
          }
        );

      if (cancelled) {
        return;
      }

      if (loadError) {
        console.error(
          "Room images load error:",
          loadError
        );

        setError(
          loadError.message ||
            "Unable to load room photos."
        );
      } else {
        setImages(
          data || []
        );
      }

      setLoading(false);
    }

    void loadImages();

    return () => {
      cancelled = true;
    };
  }, [room?.id]);

  async function uploadPhotos(
    event
  ) {
    const files =
      Array.from(
        event.target.files || []
      );

    event.target.value = "";

    if (
      files.length === 0
    ) {
      return;
    }

    if (
      !supabase ||
      !user?.id ||
      !hotelId ||
      !room?.id
    ) {
      setError(
        "Room or hotel information is missing."
      );

      return;
    }

    for (const file of files) {
      if (
        !ALLOWED_TYPES.includes(
          file.type
        )
      ) {
        setError(
          "Only JPG, PNG and WEBP images are allowed."
        );

        return;
      }

      if (
        file.size >
        MAX_FILE_SIZE
      ) {
        setError(
          "Each image must be 8MB or smaller."
        );

        return;
      }
    }

    setUploading(true);
    setError("");
    setMessage("");

    const uploadedRows = [];

    try {
      for (
        let index = 0;
        index < files.length;
        index += 1
      ) {
        const file =
          files[index];

        const extension =
          file.name
            .split(".")
            .pop()
            ?.toLowerCase() ||
          "jpg";

        const fileName =
          `${Date.now()}-${index}-${crypto.randomUUID()}.${extension}`;

        const storagePath =
          `${user.id}/${hotelId}/rooms/${room.id}/${fileName}`;

        const {
          error: uploadError,
        } = await supabase.storage
          .from("hotel-media")
          .upload(
            storagePath,
            file,
            {
              cacheControl:
                "3600",

              upsert: false,
            }
          );

        if (uploadError) {
          throw uploadError;
        }

        const {
          data: publicData,
        } = supabase.storage
          .from("hotel-media")
          .getPublicUrl(
            storagePath
          );

        const imageUrl =
          publicData?.publicUrl;

        if (!imageUrl) {
          throw new Error(
            "Unable to generate image URL."
          );
        }

        const {
          data: inserted,
          error: insertError,
        } = await supabase
          .from("room_images")
          .insert({
            room_id:
              room.id,

            hotel_id:
              hotelId,

            image_url:
              imageUrl,

            storage_path:
              storagePath,

            sort_order:
              images.length +
              uploadedRows.length,
          })
          .select(`
            id,
            room_id,
            hotel_id,
            image_url,
            storage_path,
            sort_order,
            created_at
          `)
          .single();

        if (insertError) {
          await supabase.storage
            .from("hotel-media")
            .remove([
              storagePath,
            ]);

          throw insertError;
        }

        uploadedRows.push(
          inserted
        );
      }

      setImages(
        (current) => [
          ...current,
          ...uploadedRows,
        ]
      );

      setMessage(
        `${uploadedRows.length} photo${
          uploadedRows.length ===
          1
            ? ""
            : "s"
        } uploaded successfully.`
      );
    } catch (uploadError) {
      console.error(
        "Room photo upload error:",
        uploadError
      );

      setError(
        uploadError.message ||
          "Unable to upload room photos."
      );
    }

    setUploading(false);
  }

  async function deleteImage(
    image
  ) {
    if (
      !supabase ||
      !image?.id
    ) {
      return;
    }

    const confirmed =
      window.confirm(
        "Delete this room photo?"
      );

    if (!confirmed) {
      return;
    }

    setDeletingId(
      image.id
    );

    setError("");
    setMessage("");

    if (
      image.storage_path
    ) {
      const {
        error: storageError,
      } = await supabase.storage
        .from("hotel-media")
        .remove([
          image.storage_path,
        ]);

      if (storageError) {
        console.error(
          "Room image storage delete error:",
          storageError
        );
      }
    }

    const {
      error: deleteError,
    } = await supabase
      .from("room_images")
      .delete()
      .eq(
        "id",
        image.id
      );

    if (deleteError) {
      console.error(
        "Room image delete error:",
        deleteError
      );

      setError(
        deleteError.message ||
          "Unable to delete photo."
      );

      setDeletingId(null);
      return;
    }

    setImages(
      (current) =>
        current.filter(
          (item) =>
            item.id !==
            image.id
        )
    );

    setMessage(
      "Room photo deleted."
    );

    setDeletingId(null);
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-4">

      <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[28px] bg-white shadow-2xl">

        <div className="sticky top-0 z-20 flex items-start justify-between border-b border-gray-100 bg-white p-6">

          <div>
            <p
              className="text-xs font-black uppercase tracking-[0.13em]"
              style={{
                color:
                  "var(--primary)",
              }}
            >
              Room Management
            </p>

            <h2 className="mt-2 text-2xl font-black text-gray-900">
              Room Photos
            </h2>

            <p className="mt-1 text-sm font-semibold text-gray-400">
              {room?.room_name}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={
              uploading
            }
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600"
          >
            <X size={20} />
          </button>

        </div>


        <div className="p-6">

          {error && (
            <div className="mb-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
              {message}
            </div>
          )}


          <div className="rounded-[24px] border border-dashed border-gray-300 bg-gray-50 p-6 text-center">

            <Images
              size={38}
              className="mx-auto text-gray-300"
            />

            <h3 className="mt-4 font-black text-gray-800">
              Upload Room Photos
            </h3>

            <p className="mt-2 text-sm font-semibold text-gray-400">
              JPG, PNG or WEBP. Maximum 8MB per image.
            </p>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={
                uploadPhotos
              }
              className="hidden"
            />

            <button
              type="button"
              disabled={
                uploading
              }
              onClick={() =>
                inputRef.current?.click()
              }
              className="primary-btn mt-5 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2
                    size={17}
                    className="mr-2 animate-spin"
                  />

                  Uploading...
                </>
              ) : (
                <>
                  <Upload
                    size={17}
                    className="mr-2"
                  />

                  Upload Photos
                </>
              )}
            </button>

          </div>


          <div className="mt-8">

            <div className="flex items-center justify-between">

              <div>
                <h3 className="text-xl font-black text-gray-900">
                  Photo Gallery
                </h3>

                <p className="mt-1 text-sm font-semibold text-gray-400">
                  {images.length} photo
                  {images.length === 1
                    ? ""
                    : "s"}
                </p>
              </div>

            </div>


            {loading ? (
              <div className="flex min-h-56 items-center justify-center">

                <Loader2
                  size={30}
                  className="animate-spin"
                  style={{
                    color:
                      "var(--primary)",
                  }}
                />

              </div>
            ) : images.length ===
              0 ? (
              <div className="mt-6 rounded-[24px] bg-gray-50 p-10 text-center">

                <Images
                  size={40}
                  className="mx-auto text-gray-300"
                />

                <p className="mt-4 font-black text-gray-700">
                  No room photos yet
                </p>

              </div>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {images.map(
                  (image) => (
                    <div
                      key={
                        image.id
                      }
                      className="group relative overflow-hidden rounded-[22px] bg-gray-100"
                    >

                      <img
                        src={
                          image.image_url
                        }
                        alt={
                          room?.room_name ||
                          "Room"
                        }
                        className="h-56 w-full object-cover"
                      />

                      <button
                        type="button"
                        title="Delete photo"
                        disabled={
                          deletingId ===
                          image.id
                        }
                        onClick={() =>
                          deleteImage(
                            image
                          )
                        }
                        className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-red-600 shadow-md disabled:opacity-50"
                      >
                        {deletingId ===
                        image.id ? (
                          <Loader2
                            size={17}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2
                            size={17}
                          />
                        )}
                      </button>

                    </div>
                  )
                )}

              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}