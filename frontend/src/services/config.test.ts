import { localMediaPrefix } from './config';

describe('localMediaPrefix', () => {
  it('allows http media only from a server on this computer, in API mode', () => {
    expect(localMediaPrefix(true, 'http://127.0.0.1:8000/api/v1/')).toBe('http://127.0.0.1:8000/media/');
    expect(localMediaPrefix(false, 'http://127.0.0.1:8000/api/v1/')).toBeNull();
    for (const url of ['https://api.example.com/api/v1/', 'http://api.example.com/', 'http://localhost.example.com/', ''])
      expect(localMediaPrefix(true, url)).toBeNull();
  });
});
