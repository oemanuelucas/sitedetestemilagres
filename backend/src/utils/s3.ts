import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import { v4 as uuidv4 } from 'uuid';

const endpoint = process.env.S3_ENDPOINT;
const region = process.env.S3_REGION || 'us-east-1';
const accessKeyId = process.env.S3_ACCESS_KEY;
const secretAccessKey = process.env.S3_SECRET_KEY;
const bucket = process.env.S3_BUCKET;

// Instancia um cliente S3 usando as variáveis de ambiente.  O endpoint permite usar serviços compatíveis (MinIO).
const s3 = new S3Client({
  endpoint,
  region,
  credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
  forcePathStyle: true,
});

export async function uploadParaS3(file: Express.Multer.File): Promise<string> {
  if (!bucket) throw new Error('S3_BUCKET não configurado');
  const extension = file.originalname.split('.').pop();
  const key = `${uuidv4()}.${extension}`;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
  });
  await s3.send(command);
  // Monta URL pública assumindo que o bucket está configurado para acesso público ou via CDN
  let endpointUrl = endpoint || '';
  if (endpointUrl.endsWith('/')) endpointUrl = endpointUrl.slice(0, -1);
  return `${endpointUrl}/${bucket}/${key}`;
}