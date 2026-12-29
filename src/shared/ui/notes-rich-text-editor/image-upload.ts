import type { RawEditorOptions } from 'tinymce'
import { uploadSiteAdminImage } from '@/shared/services/siteadmin-uploads'

type ImagesUploadHandler = NonNullable<RawEditorOptions['images_upload_handler']>

/** Image file extensions the image dialog's Upload tab accepts. */
export const IMAGE_FILE_TYPES = 'jpeg,jpg,png,webp,gif,svg'

/** Image MIME types the SiteAdmin upload endpoint accepts. */
const IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']

/** Mirrors the backend's `MAX_ATTACHMENT_BYTES` (10 MB). */
const MAX_IMAGE_BYTES = 10 * 1024 * 1024

/**
 * Upload handler for TinyMCE's image dialog: the SiteAdmin upload endpoint
 * every other site-admin image control uses (`POST
 * /api/v1/siteadmin/uploads/attachment`), resolving to the stored image's URL.
 * A rejection shows TinyMCE's own error message in the dialog; a failed
 * request also gets the api client's usual error toast.
 */
export const imageUploadHandler: ImagesUploadHandler = async (blobInfo) => {
  const blob = blobInfo.blob()
  const file = blob instanceof File ? blob : new File([blob], blobInfo.filename(), { type: blob.type })
  if (!IMAGE_MIME_TYPES.includes(file.type)) {
    throw { message: 'Unsupported image type. Use JPG, PNG, WEBP, GIF or SVG.', remove: true }
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw { message: 'The image is too large. The maximum is 10 MB.', remove: true }
  }
  try {
    return await uploadSiteAdminImage(file)
  } catch {
    throw { message: 'Could not upload the image', remove: true }
  }
}
