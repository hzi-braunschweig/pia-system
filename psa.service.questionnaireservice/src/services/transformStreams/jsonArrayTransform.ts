/*
 * SPDX-FileCopyrightText: 2026 Helmholtz-Zentrum für Infektionsforschung GmbH (HZI) <PiaPost@helmholtz-hzi.de>
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Stream, Transform, TransformCallback } from 'node:stream';

/**
 * A transform stream which receives objects and serializes them to a json stream.
 */
export class JsonArrayTransform<T> extends Transform {
  private first = true;

  public constructor() {
    super({
      writableObjectMode: true,
      readableObjectMode: false,
    });
  }

  /**
   * Converts a object stream to a JSON stream
   * @param stream a stream of objects to convert to an string stream (formatted as on JSON array)
   * @returns a string stream that is mimicked as one array. This is a workaround for tsoa.
   */
  public static streamJsonAsMimickedArray<T>(stream: Stream): T[] {
    const jsonArrayStream = stream.pipe(new JsonArrayTransform<T>());
    // mimic as array type for tsoa to generate correct types
    return jsonArrayStream as unknown as T[];
  }

  public _transform(
    chunk: T,
    _encoding: BufferEncoding,
    callback: TransformCallback
  ): void {
    if (this.first) {
      this.first = false;
      this.push('[');
    } else {
      this.push(',');
    }
    this.push(JSON.stringify(chunk));
    callback();
  }

  public _final(callback: (error?: Error | null) => void): void {
    this.push(']');
    callback();
  }
}
