using System.Text;

namespace Tily.Core.Files;

public sealed record DecodedTextModel(Encoding Encoding, string Text);

public static class TextDecoding
{
    private const byte NulByte = 0;
    private static readonly UTF8Encoding Utf8WithoutBom = new(false);
    private static readonly UTF8Encoding Utf8WithBom = new(true);
    private static readonly UTF8Encoding StrictUtf8 = new(false, true);

    public static DecodedTextModel? Decode(ReadOnlySpan<byte> bytes, bool truncated = false)
    {
        if (bytes.StartsWith(Utf8WithBom.Preamble))
        {
            return new DecodedTextModel(Utf8WithBom, Utf8WithBom.GetString(Utf8Usable(bytes[Utf8WithBom.Preamble.Length..], truncated)));
        }

        if (bytes.StartsWith(Encoding.Unicode.Preamble))
        {
            return new DecodedTextModel(Encoding.Unicode, Utf16Text(Encoding.Unicode, bytes));
        }

        if (bytes.StartsWith(Encoding.BigEndianUnicode.Preamble))
        {
            return new DecodedTextModel(Encoding.BigEndianUnicode, Utf16Text(Encoding.BigEndianUnicode, bytes));
        }

        if (bytes.Contains(NulByte))
        {
            return null;
        }

        try
        {
            return new DecodedTextModel(Utf8WithoutBom, StrictUtf8.GetString(Utf8Usable(bytes, truncated)));
        }
        catch (DecoderFallbackException)
        {
            return new DecodedTextModel(Encoding.Latin1, Encoding.Latin1.GetString(bytes));
        }
    }

    private static string Utf16Text(Encoding encoding, ReadOnlySpan<byte> bytes)
    {
        var body = bytes[encoding.Preamble.Length..];
        return encoding.GetString(body[..(body.Length - body.Length % 2)]);
    }

    private static ReadOnlySpan<byte> Utf8Usable(ReadOnlySpan<byte> bytes, bool truncated) =>
        truncated ? bytes[..CompleteUtf8Length(bytes)] : bytes;

    private static int CompleteUtf8Length(ReadOnlySpan<byte> bytes)
    {
        var start = bytes.Length;
        while (start > 0 && bytes.Length - start < 3 && (bytes[start - 1] & 0xC0) == 0x80)
        {
            start--;
        }

        if (start == 0 || bytes[start - 1] < 0x80)
        {
            return bytes.Length;
        }

        var lead = bytes[start - 1];
        var expected = lead >= 0xF0 ? 4 : lead >= 0xE0 ? 3 : lead >= 0xC0 ? 2 : 1;
        return bytes.Length - (start - 1) >= expected ? bytes.Length : start - 1;
    }
}
