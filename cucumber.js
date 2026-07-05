module.exports = {
  default: {
    paths: ['src/features/**/*.feature'],
    import: ['src/implementation/support.ts', 'src/implementation/steps.ts'],
    format: ['progress', 'html:reports/cucumber-report.html'],
  },
};
