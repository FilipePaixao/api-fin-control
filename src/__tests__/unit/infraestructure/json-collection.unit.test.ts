import fs from 'fs';
import os from 'os';
import path from 'path';
import { JsonCollection } from '../../../infraestructure/db/local/json-collection';

interface INote {
  id: string;
  title: string;
  code?: string;
  at?: Date;
}

describe('JsonCollection', () => {
  let directory: string;
  const open = () =>
    new JsonCollection<INote>({
      name: 'notes',
      directory,
      unique: [{ name: 'code', read: (note) => note.code }],
      validate: (note) => {
        if (!note.title) throw new Error('title is required');
      },
    });

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'collection-'));
  });

  afterEach(() => {
    fs.rmSync(directory, { recursive: true });
  });

  it('Should survive a restart and bring dates back', () => {
    const at = new Date('2026-03-01T10:00:00.000Z');
    open().insert({ id: '1', title: 'a', at });

    expect(open().findOne({ id: '1' })).toEqual({ id: '1', title: 'a', at });
    expect(fs.readdirSync(directory)).toEqual(['notes.json']);
  });

  it('Should hand out copies, never the stored object', () => {
    const notes = open();
    notes.insert({ id: '1', title: 'a' });

    notes.findOne({ id: '1' })!.title = 'changed';

    expect(notes.findOne({ id: '1' })?.title).toBe('a');
  });

  it('Should ignore undefined on update and clear only what was asked', () => {
    const notes = open();
    notes.insert({ id: '1', title: 'a', code: 'x' });

    expect(notes.update('1', { title: undefined })?.title).toBe('a');
    expect(notes.update('1', {}, ['code'])).toEqual({ id: '1', title: 'a' });
    expect(notes.update('missing', { title: 'b' })).toBeNull();
  });

  it('Should enforce unique values, allowing them to be absent', () => {
    const notes = open();
    notes.insertMany([
      { id: '1', title: 'a' },
      { id: '2', title: 'b' },
      { id: '3', title: 'c', code: 'x' },
    ]);

    expect(() => notes.insert({ id: '3', title: 'd' })).toThrow(/id/);
    expect(() => notes.insert({ id: '4', title: 'd', code: 'x' })).toThrow(
      /code/,
    );
    expect(() => notes.update('1', { code: 'x' })).toThrow(/code/);
  });

  it('Should save nothing when one item of a batch is invalid', () => {
    const notes = open();

    expect(() =>
      notes.insertMany([
        { id: '1', title: 'a' },
        { id: '2', title: '' },
      ]),
    ).toThrow(/title/);

    expect(notes.find()).toEqual([]);
    expect(open().find()).toEqual([]);
  });
});
