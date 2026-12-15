import { describe, expect, it } from 'vitest';
import { crc32, sheetName, toXlsx } from '../src/app/lib/xlsx';

const text = (b: Uint8Array) => new TextDecoder().decode(b);

describe('exportar a Excel', () => {
  it('calcula el CRC-32 estándar', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('limpia el nombre de la hoja', () => {
    expect(sheetName('Retro [sprint] 3/4: ¿qué?')).toBe('Retro sprint 3 4 ¿qué');
    expect(sheetName('   ')).toBe('Ronda');
    expect([...sheetName('x'.repeat(40))]).toHaveLength(31);
  });

  it('genera un ZIP con las partes de un libro y el texto escapado', () => {
    const out = toXlsx([{ name: 'Retro', rows: [['Columna', 'Nota', 'Votos'], ['Ideas', '<a> & "b"\n=1+1', 3]] }]);
    expect([...out.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const s = text(out);
    for (const part of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml', 'xl/styles.xml'])
      expect(s).toContain(part);
    expect(s).toContain('&lt;a&gt; &amp; &quot;b&quot;\n=1+1');
    expect(s).toContain('<c r="C2" s="3"><v>3</v></c>');
    expect(s).not.toContain('<f>');
  });
});
