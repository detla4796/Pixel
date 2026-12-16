const fs = require("fs/promises");
const path = require("path");
const { AppError } = require("./errors");

const publicDirectory = path.join(__dirname, "public");
const imagesDirectory = path.join(publicDirectory, "images");
const maxWidth = 300;
const maxHeight = 200;
const maxFileSize = 1024 * 1024;
const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

async function savePhoto(article, dataUrl) {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(
    String(dataUrl),
  );
  if (match === null) {
    throw new AppError(400, "Фото должно быть изображением в формате PNG.");
  }
  const buffer = Buffer.from(match[1], "base64");
  if (buffer.length > maxFileSize) {
    throw new AppError(400, "Размер файла с фото слишком большой.");
  }
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(pngSignature)) {
    throw new AppError(
      400,
      "Файл с фото повреждён или не является изображением PNG.",
    );
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width === 0 || height === 0 || width > maxWidth || height > maxHeight) {
    throw new AppError(
      400,
      `Размер фото не должен превышать ${maxWidth}×${maxHeight} пикселей.`,
    );
  }
  const safeArticle = article.replace(/[^A-Za-z0-9_-]/g, "_");
  const fileName = `${safeArticle}-${Date.now()}.png`;
  await fs.mkdir(imagesDirectory, { recursive: true });
  await fs.writeFile(path.join(imagesDirectory, fileName), buffer);
  return `images/${fileName}`;
}

async function deletePhoto(photoPath) {
  const fullPath = path.resolve(publicDirectory, photoPath);
  if (!fullPath.startsWith(imagesDirectory + path.sep)) {
    return;
  }
  try {
    await fs.unlink(fullPath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(error);
    }
  }
}

module.exports = { savePhoto, deletePhoto };
