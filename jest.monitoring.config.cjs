module.exports = {
  displayName: 'Monitoring',

  rootDir: __dirname,

  testEnvironment: 'node',

  testMatch: [
    '<rootDir>/__tests__/analytics/**/*.test.ts',
  ],

  transform: {
    '^.+\\.tsx?$': [
      'babel-jest',
      {
        babelrc: false,
        configFile: false,

        presets: [
          '@babel/preset-typescript',
        ],

        plugins: [
          '@babel/plugin-transform-modules-commonjs',
        ],
      },
    ],
  },

  moduleFileExtensions: [
    'ts',
    'tsx',
    'js',
    'json',
    'node',
  ],

  globals: {
    __DEV__: true,
  },

  clearMocks: true,
};