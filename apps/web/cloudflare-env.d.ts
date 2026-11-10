declare namespace Cloudflare {
  interface Env {
    DISCOVERY_GITHUB_TOKEN?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
