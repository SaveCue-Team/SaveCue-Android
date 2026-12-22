// setPrototypeOf keeps `instanceof` working when TS/Babel compiles to older targets.

export class InvalidUrlError extends Error {
  constructor(message = 'Invalid URL') {
    super(message);
    this.name = 'InvalidUrlError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NoUrlInShareError extends Error {
  constructor(message = 'No http(s) URL found in shared content') {
    super(message);
    this.name = 'NoUrlInShareError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class MetadataFetchError extends Error {
  constructor(public code: number | 'timeout' | 'network', message?: string) {
    super(message ?? `Metadata fetch failed: ${code}`);
    this.name = 'MetadataFetchError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
export class BookmarkNotFoundError extends Error {
  constructor(public id: string, message = `Bookmark not found: ${id}`) {
    super(message);
    this.name = 'BookmarkNotFoundError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class InvalidTagError extends Error {
  constructor(message = 'Invalid tag') {
    super(message);
    this.name = 'InvalidTagError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
