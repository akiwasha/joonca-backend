interface NodeModule {
  hot: any;
}

interface ProcessEnv {
  NODE_DEBUG: string;
  NODE_HOST: string;
  NODE_PORT: string;
  NODE_ENV: 'development' | 'production';
}

