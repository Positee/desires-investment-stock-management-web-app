import { MAX_PICTURE_BYTES } from "./products";

export const PICTURE_ERROR = "That picture couldn't be used. Choose a JPG, PNG or WebP photo.";

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

export async function readPicture(picture: Blob) {
  if (picture.size === 0 || picture.size > MAX_PICTURE_BYTES) return null;
  const data = Buffer.from(await picture.arrayBuffer());
  return JPEG_SIGNATURE.every((byte, index) => data[index] === byte) ? data : null;
}
