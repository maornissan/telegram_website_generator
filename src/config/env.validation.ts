import * as Joi from 'joi';

/** The subset of validated env the credential cross-check reads. */
interface ProviderEnv {
  LLM_PROVIDER?: string;
  ANTHROPIC_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  OPENROUTER_MODEL?: string;
  OPENAI_API_KEY?: string;
  AZURE_OPENAI_API_KEY?: string;
  AZURE_OPENAI_ENDPOINT?: string;
  AZURE_OPENAI_DEPLOYMENT?: string;
  IMAGE_PROVIDER?: string;
  UNSPLASH_ACCESS_KEY?: string;
  UNSPLASH_APPLICATION_ID?: string;
  UNSPLASH_SECRET_KEY?: string;
  PEXELS_API_KEY?: string;
  IMAGEGEN_PROVIDER?: string;
  IMAGEGEN_OPENAI_API_KEY?: string;
  IMAGEGEN_AZURE_OPENAI_API_KEY?: string;
  IMAGEGEN_AZURE_OPENAI_ENDPOINT?: string;
  IMAGEGEN_AZURE_OPENAI_DEPLOYMENT?: string;
  IMAGEGEN_OPENROUTER_API_KEY?: string;
  IMAGEGEN_OPENROUTER_MODEL?: string;
}

/**
 * Validates process.env at boot. Keys for external providers are optional —
 * the default "mock" providers let the whole app run with no credentials.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  OUTPUT_ROOT: Joi.string().default('./generated'),

  // Telegram (optional so tests/CI can boot without a token)
  TELEGRAM_BOT_TOKEN: Joi.string().allow('').optional(),

  // Database
  DATABASE_URL: Joi.string().optional(),
  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USERNAME: Joi.string().default('postgres'),
  DB_PASSWORD: Joi.string().allow('').default('postgres'),
  DB_DATABASE: Joi.string().default('tg_whitepage_gen'),
  DB_SYNCHRONIZE: Joi.boolean().optional(),
  DB_LOGGING: Joi.boolean().optional(),

  // LLM
  LLM_PROVIDER: Joi.string()
    .valid('anthropic', 'openai', 'azure', 'bedrock', 'mock', 'openrouter')
    .default('mock'),
  ANTHROPIC_API_KEY: Joi.string().optional(),
  ANTHROPIC_MODEL: Joi.string().optional(),
  OPENAI_API_KEY: Joi.string().optional(),
  OPENAI_MODEL: Joi.string().optional(),
  AZURE_OPENAI_API_KEY: Joi.string().optional(),
  AZURE_OPENAI_ENDPOINT: Joi.string().uri().optional(),
  AZURE_OPENAI_DEPLOYMENT: Joi.string().optional(),
  AZURE_OPENAI_API_VERSION: Joi.string().optional(),
  BEDROCK_API_KEY: Joi.string().optional(),
  BEDROCK_MODEL: Joi.string().optional(),
  BEDROCK_ENDPOINT: Joi.string().uri().optional(),
  BEDROCK_PROJECT: Joi.string().optional(),
  BEDROCK_IS_CLAUDE: Joi.boolean().optional(),
  LLM_MAX_TOKENS: Joi.number().optional(),
  LLM_TEMPERATURE: Joi.number().optional(),

  // Images
  IMAGE_PROVIDER: Joi.string()
    .valid('unsplash', 'pexels', 'mock')
    .default('mock'),
  // Unsplash issues three credentials per app. Only the access key is needed
  // for public search/download actions; the application id and secret key are
  // for OAuth user-auth flows the current pipeline doesn't use.
  UNSPLASH_ACCESS_KEY: Joi.string().optional(),
  UNSPLASH_APPLICATION_ID: Joi.string().optional(),
  UNSPLASH_SECRET_KEY: Joi.string().optional(),
  UNSPLASH_APP_NAME: Joi.string().optional(),
  PEXELS_API_KEY: Joi.string().optional(),

  // Image generation (logo + optional AI section images)
  IMAGEGEN_PROVIDER: Joi.string()
    .valid('openai', 'azure', 'mock', 'openrouter')
    .default('mock'),
  IMAGEGEN_OPENAI_API_KEY: Joi.string().optional(),
  IMAGEGEN_MODEL: Joi.string().optional(),
  IMAGEGEN_AZURE_OPENAI_API_KEY: Joi.string().optional(),
  IMAGEGEN_AZURE_OPENAI_ENDPOINT: Joi.string().uri().optional(),
  IMAGEGEN_AZURE_OPENAI_DEPLOYMENT: Joi.string().optional(),
  IMAGEGEN_AZURE_OPENAI_API_VERSION: Joi.string().optional(),
  IMAGEGEN_OPENROUTER_API_KEY: Joi.string().optional(),
  IMAGEGEN_OPENROUTER_MODEL: Joi.string().optional(),
})
  // Enforce credentials only when the matching real provider is selected.
  .custom((value: ProviderEnv, helpers) => {
    if (value.LLM_PROVIDER === 'anthropic' && !value.ANTHROPIC_API_KEY) {
      return helpers.error('any.custom', {
        message: 'ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic',
      });
    }
    if (value.LLM_PROVIDER === 'openai' && !value.OPENAI_API_KEY) {
      return helpers.error('any.custom', {
        message: 'OPENAI_API_KEY is required when LLM_PROVIDER=openai',
      });
    }
    if (value.LLM_PROVIDER === 'azure') {
      const missing = [
        !value.AZURE_OPENAI_API_KEY && 'AZURE_OPENAI_API_KEY',
        !value.AZURE_OPENAI_ENDPOINT && 'AZURE_OPENAI_ENDPOINT',
        !value.AZURE_OPENAI_DEPLOYMENT && 'AZURE_OPENAI_DEPLOYMENT',
      ].filter(Boolean);
      if (missing.length) {
        return helpers.error('any.custom', {
          message: `${missing.join(', ')} ${
            missing.length === 1 ? 'is' : 'are'
          } required when LLM_PROVIDER=azure`,
        });
      }
    }
    if (value.IMAGEGEN_PROVIDER === 'azure') {
      const key =
        value.IMAGEGEN_AZURE_OPENAI_API_KEY ?? value.AZURE_OPENAI_API_KEY;
      const endpoint =
        value.IMAGEGEN_AZURE_OPENAI_ENDPOINT ?? value.AZURE_OPENAI_ENDPOINT;
      const deployment = value.IMAGEGEN_AZURE_OPENAI_DEPLOYMENT;
      if (!key || !endpoint || !deployment) {
        return helpers.error('any.custom', {
          message:
            'IMAGEGEN_AZURE_OPENAI_API_KEY (or AZURE_OPENAI_API_KEY), ' +
            'IMAGEGEN_AZURE_OPENAI_ENDPOINT (or AZURE_OPENAI_ENDPOINT), and ' +
            'IMAGEGEN_AZURE_OPENAI_DEPLOYMENT are required when IMAGEGEN_PROVIDER=azure',
        });
      }
    }
    if (value.IMAGE_PROVIDER === 'unsplash' && !value.UNSPLASH_ACCESS_KEY) {
      return helpers.error('any.custom', {
        message: 'UNSPLASH_ACCESS_KEY is required when IMAGE_PROVIDER=unsplash',
      });
    }
    if (value.IMAGE_PROVIDER === 'pexels' && !value.PEXELS_API_KEY) {
      return helpers.error('any.custom', {
        message: 'PEXELS_API_KEY is required when IMAGE_PROVIDER=pexels',
      });
    }
    return value;
  }, 'provider credential check');
