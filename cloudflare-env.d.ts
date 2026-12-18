declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    ADMIN_EMAIL: string;
    ADMIN_LOCAL_LOGIN: string;
    ADMIN_LOCAL_PASSWORD: string;
    ROOM_LINK_KEY: string;
    BUCKET?: R2Bucket;
  }
}
