// Where the API stores uploaded images (its S3_PUBLIC_URL). While it is not set, no image of a user is loaded.
const IMAGE_BASE_URL = (process.env.EXPO_PUBLIC_IMAGE_BASE_URL ?? "").replace(/\/+$/, "");

export const UPLOADED_IMAGE_FOLDER = IMAGE_BASE_URL && `${IMAGE_BASE_URL}/images/`;

// The API names an upload images/<user id>/<UUID>.<extension>.
const UPLOADED_FILE_PATTERN = /^\d+\/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|gif|webp)$/;

// Other users choose these addresses, and loading one tells its server who is looking and when.
export function isUploadedImage(url: string) {
    return UPLOADED_IMAGE_FOLDER !== "" && url.startsWith(UPLOADED_IMAGE_FOLDER) && UPLOADED_FILE_PATTERN.test(url.slice(UPLOADED_IMAGE_FOLDER.length));
}
