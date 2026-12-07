namespace Tily.Core.Files;

public sealed record FilePreviewModel(string Path, string Name, PreviewKind Kind, string? Language, string Content, bool Truncated, string BaseUrl, string? Error)
{
    public string? Url { get; init; }

    public string? Version { get; init; }
}

public static class FilePreview
{
    public const int MaxBytes = 2 * 1024 * 1024;

    public static FilePreviewModel Read(string path)
    {
        FileExplorer.RequireFullPath(path);
        var name = System.IO.Path.GetFileName(path);
        var kind = PreviewTypes.KindOf(path);
        if (kind is null)
        {
            return new FilePreviewModel(path, name, PreviewKind.Text, null, string.Empty, false, PreviewAddress.BaseUrlOf(path), $"Aperçu indisponible pour ce type de fichier : {name}. « Ouvrir dans l’éditeur » l’ouvre dans l’éditeur.");
        }

        var empty = new FilePreviewModel(path, name, kind.Value, PreviewTypes.LanguageOf(path), string.Empty, false, PreviewAddress.BaseUrlOf(path), null);
        if (kind == PreviewKind.Image)
        {
            return File.Exists(path)
                ? empty with { Content = AddressOf(path) }
                : empty with { Error = $"Le fichier n’existe plus : {path}" };
        }

        try
        {
            var version = TextFileWriter.VersionOf(path);
            var (bytes, truncated) = ReadHead(path);
            var content = TextDecoding.Decode(bytes, truncated)?.Text;
            return content is null
                ? empty with { Error = "Fichier binaire : aperçu impossible." }
                : empty with { Content = content, Truncated = truncated, Url = kind == PreviewKind.Html ? AddressOf(path) : null, Version = version };
        }
        catch (Exception exception) when (exception is FileNotFoundException or DirectoryNotFoundException)
        {
            return empty with { Error = $"Le fichier n’existe plus : {path}" };
        }
        catch (Exception exception) when (exception is UnauthorizedAccessException or IOException)
        {
            return empty with { Error = $"Fichier illisible : {exception.Message}" };
        }
    }

    private static string AddressOf(string path) =>
        $"{PreviewAddress.BaseUrlOf(path)}{Uri.EscapeDataString(System.IO.Path.GetFileName(path))}?v={File.GetLastWriteTimeUtc(path).Ticks}";

    private static (byte[] Bytes, bool Truncated) ReadHead(string path)
    {
        using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        var buffer = new byte[(int)Math.Min(stream.Length, MaxBytes)];
        stream.ReadExactly(buffer);
        return (buffer, stream.Length > MaxBytes);
    }
}
