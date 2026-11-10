const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Windows stops the bundler with EMFILE once too many cache files are open at once.
config.maxWorkers = 2;

module.exports = config;
