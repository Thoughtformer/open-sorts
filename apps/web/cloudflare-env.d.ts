declare namespace Cloudflare {
  interface Env {
    DISCOVERY_GITHUB_TOKEN?: string;
    DB?: D1Database;
    OPENSORTS_SYNC_ENABLED?: string;
    OPENSORTS_SITES_LOGIN?: string;
    OPENSORTS_LAN_DISCOVERY?: string;
    OPENSORTS_AUTH_URL?: string;
    OPENSORTS_AUTH_PROVIDERS?: string;
    OPENSORTS_AUTH_PUBLISHABLE_KEY?: string;
    OPENSORTS_GITHUB_APP_ID?: string;
    OPENSORTS_GITLAB_OAUTH_CLIENT_ID?: string;
    BUCKET?: R2Bucket;
  }
}
