import { formatFormFieldError } from './format-form-field-error';

describe('formatFormFieldError', () => {
  it('hides messages until the field is visible', () => {
    expect(formatFormFieldError(false, { required: true }, { required: 'Required' })).toBe('');
  });

  it('returns every matching validator message and additional cross-field errors', () => {
    expect(
      formatFormFieldError(
        true,
        { required: true, minlength: true, maxlength: false },
        { required: 'Required', minlength: 'Too short', maxlength: 'Too long' },
        ['Values do not match'],
      ),
    ).toBe('Required Too short Values do not match');
  });

  it('returns an empty message when no errors are present', () => {
    expect(formatFormFieldError(true, null, { required: 'Required' })).toBe('');
  });
});
