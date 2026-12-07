using System.Text;
using Tily.Core.Files;
using Xunit;

namespace Tily.Core.Tests.Files;

public sealed class TextDecodingTests
{
    private const int LateNulOffset = 9000;

    [Fact]
    public void Decode_WhenNulByteAfterFirstKilobytes_ThenReportsBinary()
    {
        byte[] bytes = [.. Encoding.ASCII.GetBytes(new string('a', LateNulOffset)), 0x00, 0x42];

        var decoded = TextDecoding.Decode(bytes);

        Assert.Null(decoded);
    }

    [Fact]
    public void Decode_WhenUtf8WithBom_ThenKeepsBomEncodingAndStripsPreamble()
    {
        byte[] bytes = [.. Encoding.UTF8.GetPreamble(), .. Encoding.UTF8.GetBytes("été")];

        var decoded = TextDecoding.Decode(bytes);

        Assert.Equal(("été", 3), (decoded!.Text, decoded.Encoding.GetPreamble().Length));
    }

    [Fact]
    public void Decode_WhenInvalidUtf8_ThenFallsBackToLatin1()
    {
        var decoded = TextDecoding.Decode([0x63, 0x61, 0x66, 0xE9]);

        Assert.Equal((Encoding.Latin1, "café"), (decoded!.Encoding, decoded.Text));
    }

    [Fact]
    public void Decode_WhenTruncatedInsideCharacter_ThenDropsIncompleteSequence()
    {
        byte[] bytes = [0x61, 0xC3];

        var decoded = TextDecoding.Decode(bytes, truncated: true);

        Assert.Equal("a", decoded!.Text);
    }

    [Fact]
    public void Decode_WhenUtf16WithOddLength_ThenIgnoresTrailingByte()
    {
        byte[] bytes = [.. Encoding.Unicode.GetPreamble(), .. Encoding.Unicode.GetBytes("ok"), 0x41];

        var decoded = TextDecoding.Decode(bytes);

        Assert.Equal("ok", decoded!.Text);
    }
}
