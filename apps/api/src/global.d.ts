declare module "*.sql?raw" {
  const content: string;
  export default content;
}

declare module "cloudflare:test" {
  import { D1Database, R2Bucket, KVNamespace, Queue } from "@cloudflare/workers-types";
  export const env: {
    DB: D1Database;
    BUCKET: R2Bucket;
    KV: KVNamespace;
    OCR_QUEUE: Queue<any>;
    JWT_SECRET: string;
    OCR_BASE_URL: string;
    OCR_MODEL_NAME: string;
    OCR_API_KEY: string;
    OCR_PROVIDER: string;
  };
}
