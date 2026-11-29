const path = require('node:path')
const webpack = require('webpack')
const HtmlWebpackPlugin = require('html-webpack-plugin')
const { ModuleFederationPlugin } = webpack.container

module.exports = (env = {}, argv = {}) => {
  const target = env.target || 'shell'
  const production = argv.mode === 'production'
  const app = {
    shell: { entry: './src/main.tsx', port: 3000 },
    malware: { entry: './src/remotes/dev-malware.tsx', port: 3001, name: 'malware', expose: './src/remotes/malware.tsx', exposedPath: './Module' },
    phishing: { entry: './src/remotes/dev-phishing.tsx', port: 3002, name: 'phishing', expose: './src/remotes/phishing.tsx', exposedPath: './Module' },
    quarantine: { entry: './src/remotes/dev-quarantine.tsx', port: 3003, name: 'quarantine', expose: './src/remotes/quarantine.tsx', exposedPath: './Module' },
  }[target]

  if (!app) throw new Error(`Unknown APP target: ${target}`)

  const federation = target === 'shell'
    ? new ModuleFederationPlugin({
        name: 'neofasa_shell',
        remotes: production
          ? {
              malware: `promise new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = new URL('/malware/remoteEntry.js', window.location.origin).href;
                script.onload = () => resolve(window.malware);
                script.onerror = () => reject(new Error('No se pudo cargar malware/remoteEntry.js'));
                document.head.appendChild(script);
              })`,
              phishing: `promise new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = new URL('/phishing/remoteEntry.js', window.location.origin).href;
                script.onload = () => resolve(window.phishing);
                script.onerror = () => reject(new Error('No se pudo cargar phishing/remoteEntry.js'));
                document.head.appendChild(script);
              })`,
              quarantine: `promise new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = new URL('/quarantine/remoteEntry.js', window.location.origin).href;
                script.onload = () => resolve(window.quarantine);
                script.onerror = () => reject(new Error('No se pudo cargar quarantine/remoteEntry.js'));
                document.head.appendChild(script);
              })`,
            }
          : {
              malware: 'malware@http://localhost:3001/remoteEntry.js',
              phishing: 'phishing@http://localhost:3002/remoteEntry.js',
              quarantine: 'quarantine@http://localhost:3003/remoteEntry.js',
            },
        shared: {
          react: { singleton: true, requiredVersion: '^18.3.1' },
          'react-dom': { singleton: true, requiredVersion: '^18.3.1' },
          'react-dom/client': { singleton: true, requiredVersion: '^18.3.1' },
          '@neofasa/shared': { singleton: true, requiredVersion: false },
        },
      })
    : new ModuleFederationPlugin({
        name: app.name,
        filename: 'remoteEntry.js',
        exposes: { [app.exposedPath]: app.expose },
        shared: {
          react: { singleton: true, requiredVersion: '^18.3.1' },
          'react-dom': { singleton: true, requiredVersion: '^18.3.1' },
          'react-dom/client': { singleton: true, requiredVersion: '^18.3.1' },
          '@neofasa/shared': { singleton: true, requiredVersion: false },
        },
      })

  return {
    mode: production ? 'production' : 'development',
    entry: { app: app.entry },
    devtool: production ? 'source-map' : 'eval-cheap-module-source-map',
    output: {
      path: path.resolve(__dirname, 'dist', target),
      filename: '[name].[contenthash:8].js',
      chunkFilename: '[name].[contenthash:8].js',
      publicPath: target === 'shell' ? '/' : `/${target}/`,
      uniqueName: `neofasa_${target}`,
      clean: true,
    },
    resolve: {
      extensions: ['.tsx', '.ts', '.jsx', '.js'],
      symlinks: true,
    },
    module: {
      rules: [
        {
          test: /\.[jt]sx?$/,
          exclude: /node_modules/,
          use: { loader: 'ts-loader', options: { transpileOnly: true, configFile: 'tsconfig.json' } },
        },
        {
          test: /\.css$/i,
          use: [
            'style-loader',
            'css-loader',
            {
              loader: 'postcss-loader',
              options: { postcssOptions: { plugins: [require('@tailwindcss/postcss')()] } },
            },
          ],
        },
        {
          test: /\.(woff2?|eot|ttf|otf|svg)$/i,
          type: 'asset/resource',
          generator: { filename: 'assets/[name][contenthash:8][ext]' },
        },
      ],
    },
    plugins: [
      federation,
      new HtmlWebpackPlugin({ template: './index.html', title: 'NEOFASA WEB // SOC-CTI PLATFORM' }),
      new webpack.DefinePlugin({
        'process.env.API_BASE_URL': JSON.stringify(production ? '/api' : 'http://localhost:4000/api'),
      }),
    ],
    optimization: { runtimeChunk: false },
    devServer: {
      port: app.port,
      host: '0.0.0.0',
      hot: true,
      historyApiFallback: true,
      allowedHosts: 'all',
      headers: { 'Access-Control-Allow-Origin': '*' },
      client: { overlay: true },
    },
    performance: { hints: production ? 'warning' : false },
  }
}
