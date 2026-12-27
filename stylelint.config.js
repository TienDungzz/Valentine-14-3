/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  rules: {
    // Enforce BEM class naming (block__element--modifier)
    'selector-class-pattern': [
      '^[a-z][a-z0-9-]*(?:__[a-z][a-z0-9-]*)?(?:--[a-z][a-z0-9-]*)?$',
      {
        message:
          'Class selectors must follow BEM naming (e.g. block, block__element, block--modifier).',
      },
    ],
    'selector-max-id': 0,
    'declaration-no-important': true,
    'selector-max-compound-selectors': 3,
    'custom-property-pattern': [
      '^[a-z][a-z0-9-]*$',
      {
        message: 'CSS custom properties must use lowercase kebab-case.',
      },
    ],
  },
};
