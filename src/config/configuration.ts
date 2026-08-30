import { resolve } from 'node:path';

export type LlmProviderName =
  | 'anthropic'
  | 'openai'
  | 'azure'
  | 'bedrock'
  | 'openrouter'
  | 'mock';

export type ImageProviderName = 'unsplash' | 'pexels' | 'mock';
export type ImageGenProviderName = 'openai' | 'azure' | 'mock' | 'openrouter';

export interface DatabaseConfig {
  url?: string;
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
}

export interface LlmConfig {
  provider: LlmProviderName;
  anthropicApiKey?: string;
  anthropicModel: string;
  openaiApiKey?: string;
  openaiModel: string;
  azureApiKey?: string;
  azureEndpoint?: string;
  azureDeployment?: string;
  azureApiVersion: string;
  bedrockApiKey?: string;
  bedrockModel: string;
  bedrockEndpoint: string;
  bedrockProject: string;
  bedrockIsClaude: boolean;
  openrouterApiKey?: string;
  openrouterModel: string;
  maxTokens: number;
  temperature: number;
}

export interface ImageConfig {
  provider: ImageProviderName;
  /** Unsplash issues three credentials per app. Only the access key is needed
   *  for public (search/download) actions; the application id and secret key
   *  are recorded for OAuth user-auth flows (unused by the current pipeline). */
  unsplashAccessKey?: string;
  unsplashApplicationId?: string;
  unsplashSecretKey?: string;
  /** App name used for the UTM attribution links Unsplash guidelines require. */
  unsplashAppName: string;
  pexelsApiKey?: string;
}

export interface ImageGenConfig {
  provider: ImageGenProviderName;
  openaiApiKey?: string;
  model: string;
  azureApiKey?: string;
  azureEndpoint?: string;
  azureDeployment?: string;
  azureApiVersion: string;
  openrouterApiKey?: string;
  openrouterModel: string;
}

export interface TelegramConfig {
  botToken: string;
  /** When false (no token), the bot is not launched — useful for CI/tests. */
  enabled: boolean;
}

export interface AppConfig {
  nodeEnv: string;
  port: number;
  outputRoot: string;
  database: DatabaseConfig;
  telegram: TelegramConfig;
  llm: LlmConfig;
  images: ImageConfig;
  imagegen: ImageGenConfig;
}

const bool = (v: string | undefined, def: boolean): boolean =>
  v === undefined ? def : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());

const int = (v: string | undefined, def: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
};

export default (): AppConfig => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? '';

  return {
    nodeEnv,
    port: int(process.env.PORT, 3000),
    outputRoot: resolve(process.env.OUTPUT_ROOT ?? './generated'),
    database: {
      url: process.env.DATABASE_URL,
      host: process.env.DB_HOST ?? 'localhost',
      port: int(process.env.DB_PORT, 5432),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_DATABASE ?? 'tg_whitepage_gen',
      synchronize: bool(process.env.DB_SYNCHRONIZE, nodeEnv !== 'production'),
      logging: bool(process.env.DB_LOGGING, false),
    },
    telegram: {
      botToken,
      enabled: botToken.length > 0,
    },
    llm: {
      provider: (process.env.LLM_PROVIDER as LlmProviderName) ?? 'mock',
      anthropicApiKey: process.env.ANTHROPIC_API_KEY,
      anthropicModel: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6',
      openaiApiKey: process.env.OPENAI_API_KEY,
      openaiModel: process.env.OPENAI_MODEL ?? 'gpt-4o',
      azureApiKey: process.env.AZURE_OPENAI_API_KEY,
      azureEndpoint: process.env.AZURE_OPENAI_ENDPOINT,
      azureDeployment: process.env.AZURE_OPENAI_DEPLOYMENT,
      azureApiVersion: process.env.AZURE_OPENAI_API_VERSION ?? '2024-10-21',
      bedrockApiKey: process.env.BEDROCK_API_KEY,
      bedrockModel: process.env.BEDROCK_MODEL ?? 'openai.gpt-5.5',
      bedrockEndpoint:
        process.env.BEDROCK_ENDPOINT ??
        'https://bedrock-mantle.us-east-1.api.aws/openai/v1',
      bedrockProject: process.env.BEDROCK_PROJECT ?? 'default',
      bedrockIsClaude: bool(process.env.BEDROCK_IS_CLAUDE, false),
      maxTokens: int(process.env.LLM_MAX_TOKENS, 4096),
      temperature: Number(process.env.LLM_TEMPERATURE ?? 0.7),
      openrouterApiKey: process.env.OPENROUTER_API_KEY,
      openrouterModel:
        process.env.OPENROUTER_MODEL ?? '~anthropic/claude-opus-latest',
    },
    images: {
      provider: (process.env.IMAGE_PROVIDER as ImageProviderName) ?? 'mock',
      unsplashAccessKey: process.env.UNSPLASH_ACCESS_KEY,
      unsplashApplicationId: process.env.UNSPLASH_APPLICATION_ID,
      unsplashSecretKey: process.env.UNSPLASH_SECRET_KEY,
      unsplashAppName: process.env.UNSPLASH_APP_NAME ?? 'tg_whitepage_gen',
      pexelsApiKey: process.env.PEXELS_API_KEY,
    },
    imagegen: {
      provider:
        (process.env.IMAGEGEN_PROVIDER as ImageGenProviderName) ?? 'mock',
      openaiApiKey:
        process.env.IMAGEGEN_OPENAI_API_KEY ?? process.env.OPENAI_API_KEY,
      model: process.env.IMAGEGEN_MODEL ?? 'gpt-image-1',
      azureApiKey:
        process.env.IMAGEGEN_AZURE_OPENAI_API_KEY ??
        process.env.AZURE_OPENAI_API_KEY,
      azureEndpoint:
        process.env.IMAGEGEN_AZURE_OPENAI_ENDPOINT ??
        process.env.AZURE_OPENAI_ENDPOINT,
      azureDeployment: process.env.IMAGEGEN_AZURE_OPENAI_DEPLOYMENT,
      azureApiVersion:
        process.env.IMAGEGEN_AZURE_OPENAI_API_VERSION ?? '2024-10-21',
      openrouterApiKey:
        process.env.IMAGEGEN_OPENROUTER_API_KEY ??
        process.env.OPENROUTER_API_KEY,
      openrouterModel:
        process.env.IMAGEGEN_OPENROUTER_MODEL ??
        '~anthropic/claude-opus-latest',
    },
  };
};
