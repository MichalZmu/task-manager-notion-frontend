module.exports = (config) => config.set({
  frameworks: ['jasmine'],
  plugins: ['karma-jasmine', 'karma-chrome-launcher', 'karma-coverage'],
  browsers: ['ChromeHeadless'],
  reporters: ['dots'],
  client: { jasmine: { random: true } },
  browserNoActivityTimeout: 60000,
  captureTimeout: 60000,
  coverageReporter: {
    dir: require('node:path').join(__dirname, 'coverage/browser'),
    subdir: '.',
    reporters: [{ type: 'json' }, { type: 'html' }, { type: 'lcovonly' }, { type: 'text-summary' }],
  },
});
