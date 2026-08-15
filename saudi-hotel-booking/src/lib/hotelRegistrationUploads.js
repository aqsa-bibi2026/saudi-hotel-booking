import {
  supabase,
} from "./supabase";


const MAX_IMAGE_SIZE =
  8 * 1024 * 1024;

const MAX_DOCUMENT_SIZE =
  10 * 1024 * 1024;

const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];


function safeFileName(
  value
) {
  return String(
    value || "file"
  )
    .toLowerCase()
    .replace(
      /[^a-z0-9._-]+/g,
      "-"
    )
    .replace(
      /-+/g,
      "-"
    );
}


function validateImage(
  file,
  label
) {
  if (!file) {
    return;
  }

  if (
    !IMAGE_TYPES.includes(
      file.type
    )
  ) {
    throw new Error(
      `${label} must be JPG, PNG or WEBP.`
    );
  }

  if (
    file.size >
    MAX_IMAGE_SIZE
  ) {
    throw new Error(
      `${label} must be 8 MB or smaller.`
    );
  }
}


function validateDocument(
  file,
  label
) {
  if (!file) {
    return;
  }

  if (
    !DOCUMENT_TYPES.includes(
      file.type
    )
  ) {
    throw new Error(
      `${label} must be PDF, JPG or PNG.`
    );
  }

  if (
    file.size >
    MAX_DOCUMENT_SIZE
  ) {
    throw new Error(
      `${label} must be 10 MB or smaller.`
    );
  }
}


async function uploadFile(
  bucket,
  path,
  file
) {
  const {
    error,
  } = await supabase
    .storage
    .from(bucket)
    .upload(
      path,
      file,
      {
        cacheControl:
          "3600",

        upsert: true,

        contentType:
          file.type,
      }
    );

  if (error) {
    console.error(
      `Storage upload error (${bucket}):`,
      error
    );

    throw new Error(
      error.message ||
        `Unable to upload ${file.name}.`
    );
  }

  return path;
}


function getPublicUrl(
  bucket,
  path
) {
  const {
    data,
  } = supabase
    .storage
    .from(bucket)
    .getPublicUrl(path);

  return (
    data?.publicUrl ||
    ""
  );
}


export async function uploadHotelApplicationFiles({
  userId,
  hotelId,
  files,
}) {
  if (
    !supabase ||
    !userId ||
    !hotelId
  ) {
    throw new Error(
      "Unable to upload hotel files."
    );
  }


  validateImage(
    files.logo,
    "Hotel logo"
  );

  validateImage(
    files.cover,
    "Cover image"
  );

  for (
    const galleryFile
    of files.gallery || []
  ) {
    validateImage(
      galleryFile,
      `Gallery image ${galleryFile.name}`
    );
  }


  validateDocument(
    files.businessLicense,
    "Business License"
  );

  validateDocument(
    files.identity,
    "CNIC / Identity"
  );


  const hotelUpdates = {};


  // =======================================================
  // LOGO
  // =======================================================

  if (files.logo) {
    const logoPath =
      `${userId}/${hotelId}/registration/logo/${safeFileName(
        files.logo.name
      )}`;


    await uploadFile(
      "hotel-media",
      logoPath,
      files.logo
    );


    hotelUpdates.logo_url =
      getPublicUrl(
        "hotel-media",
        logoPath
      );
  }


  // =======================================================
  // COVER
  // =======================================================

  if (files.cover) {
    const coverPath =
      `${userId}/${hotelId}/registration/cover/${safeFileName(
        files.cover.name
      )}`;


    await uploadFile(
      "hotel-media",
      coverPath,
      files.cover
    );


    hotelUpdates.cover_image_url =
      getPublicUrl(
        "hotel-media",
        coverPath
      );
  }


  // =======================================================
  // BUSINESS LICENSE
  // =======================================================

  if (
    files.businessLicense
  ) {
    const licensePath =
      `${userId}/${hotelId}/registration/documents/business-license/${safeFileName(
        files.businessLicense.name
      )}`;


    await uploadFile(
      "hotel-documents",
      licensePath,
      files.businessLicense
    );


    hotelUpdates
      .business_license_path =
        licensePath;
  }


  // =======================================================
  // IDENTITY DOCUMENT
  // =======================================================

  if (files.identity) {
    const identityPath =
      `${userId}/${hotelId}/registration/documents/identity/${safeFileName(
        files.identity.name
      )}`;


    await uploadFile(
      "hotel-documents",
      identityPath,
      files.identity
    );


    hotelUpdates
      .identity_document_path =
        identityPath;
  }


  // =======================================================
  // GALLERY
  // =======================================================

  const galleryRows = [];


  for (
    let index = 0;
    index <
    (files.gallery || [])
      .length;
    index += 1
  ) {
    const galleryFile =
      files.gallery[index];


    const galleryPath =
      `${userId}/${hotelId}/registration/gallery/${String(
        index + 1
      ).padStart(
        3,
        "0"
      )}-${safeFileName(
        galleryFile.name
      )}`;


    await uploadFile(
      "hotel-media",
      galleryPath,
      galleryFile
    );


    galleryRows.push({
      hotel_id:
        hotelId,

      image_url:
        getPublicUrl(
          "hotel-media",
          galleryPath
        ),

      storage_path:
        galleryPath,

      sort_order:
        index,
    });
  }


  if (
    galleryRows.length > 0
  ) {
    const {
      error:
        galleryError,
    } = await supabase
      .from("hotel_gallery")
      .insert(
        galleryRows
      );


    if (galleryError) {
      console.error(
        "Gallery save error:",
        galleryError
      );

      throw new Error(
        galleryError.message ||
          "Hotel gallery could not be saved."
      );
    }
  }


  return {
    hotelUpdates,
    galleryCount:
      galleryRows.length,
  };
}
