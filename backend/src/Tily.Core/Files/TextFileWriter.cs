using System.Globalization;
using System.Text;
using Tily.Core.Session;

namespace Tily.Core.Files;

public static class TextFileWriter
{
    private const string Crlf = "\r\n";
    private const string Lf = "\n";
    private const string Cr = "\r";
    private const char LastLatin1Char = 'ÿ';

    public static string? VersionOf(string path) =>
        File.Exists(path) ? File.GetLastWriteTimeUtc(path).Ticks.ToString(CultureInfo.InvariantCulture) : null;

    public static string? Save(string path, string content, string? version, bool force)
    {
        FileExplorer.RequireFullPath(path);
        var kind = PreviewTypes.KindOf(path);
        if (kind is null or PreviewKind.Image)
        {
            return $"Ce type de fichier ne se modifie pas dans Tily : {Path.GetFileName(path)}.";
        }

        try
        {
            var current = VersionOf(path);
            if (!force && current != version)
            {
                return current is null
                    ? $"Le fichier a été supprimé depuis son ouverture : {path}"
                    : "Le fichier a été modifié sur le disque depuis son ouverture.";
            }

            if (current is not null && new FileInfo(path).Length > FilePreview.MaxBytes)
            {
                return "Fichier trop volumineux pour être modifié dans Tily (plus de 2 Mo).";
            }

            var existing = current is null ? [] : File.ReadAllBytes(path);

            var (encoding, text) = Detect(existing);
            if (encoding is null)
            {
                return "Fichier binaire : modification impossible.";
            }

            var output = WithLineEndings(content, text.Contains(Crlf, StringComparison.Ordinal) ? Crlf : Lf);
            var invalid = encoding == Encoding.Latin1 ? FirstOutsideLatin1(output) : null;
            if (invalid is not null)
            {
                return $"Ce fichier est encodé en Latin-1 : le caractère « {invalid} » ne peut pas y être enregistré.";
            }

            AtomicFile.Write(path, [.. encoding.GetPreamble(), .. encoding.GetBytes(output)]);
            return null;
        }
        catch (Exception exception) when (exception is UnauthorizedAccessException or IOException)
        {
            return $"Enregistrement impossible : {exception.Message}";
        }
    }

    public static (Encoding? Encoding, string Text) Detect(byte[] bytes) =>
        TextDecoding.Decode(bytes) is { } decoded ? (decoded.Encoding, decoded.Text) : (null, string.Empty);

    public static string WithLineEndings(string content, string newLine) =>
        content.Replace(Crlf, Lf, StringComparison.Ordinal).Replace(Cr, Lf, StringComparison.Ordinal).Replace(Lf, newLine, StringComparison.Ordinal);

    public static string? FirstOutsideLatin1(string text)
    {
        var index = text.AsSpan().IndexOfAnyExceptInRange(char.MinValue, LastLatin1Char);
        return index < 0 ? null : char.IsHighSurrogate(text[index]) && index + 1 < text.Length ? text.Substring(index, 2) : text[index].ToString();
    }
}
