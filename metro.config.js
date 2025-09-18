const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    assetExts: ['tflite', 'bin', 'txt', 'jpg', 'png', 'json', 'mp4', 'mov'],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
