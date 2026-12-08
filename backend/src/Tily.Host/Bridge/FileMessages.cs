using System.Text.Json.Serialization;
using Tily.Core.Files;

namespace Tily.Host.Bridge;

public sealed record FilesListedMessage(string Path, IReadOnlyList<FileEntryModel> Entries, int Total, string? Error) : IBridgeMessage
{
    public string Type => "files.listed";
}

public sealed record FilesSearchedMessage(string Path, string Root, IReadOnlyList<string> Files, IReadOnlyList<string> Changed, bool Truncated, string? Error) : IBridgeMessage
{
    public string Type => "files.searched";
}

public sealed record FilesCreatedMessage(string Path) : IBridgeMessage
{
    public string Type => "files.created";
}

public sealed record FilesRenamedMessage(string Path, string Target) : IBridgeMessage
{
    public string Type => "files.renamed";
}

public sealed record FilesDeletedMessage(string Path) : IBridgeMessage
{
    public string Type => "files.deleted";
}

public sealed record HostResourceResultMessage(string Id, string? Path, string? ContentType) : IBridgeMessage
{
    public string Type => "host.resourceResult";
}

public sealed record HostPreviewDocumentMessage(string? Url) : IBridgeMessage
{
    public string Type => "host.previewDocument";
}

public sealed record PreviewSavedMessage(FilePreviewModel Preview) : IBridgeMessage
{
    public string Type => "preview.saved";
}

public sealed record PreviewSaveFailedMessage(FilePreviewModel Preview, string Message) : IBridgeMessage
{
    public string Type => "preview.saveFailed";
}

public sealed record PreviewLoadedMessage(FilePreviewModel Preview, string? Anchor, bool Reload) : IBridgeMessage
{
    public string Type => "preview.loaded";
}

public sealed record PreviewRequestedMessage(string Pane, string Path) : IBridgeMessage
{
    public string Type => "preview.requested";
}

[JsonSerializable(typeof(FilesListedMessage))]
[JsonSerializable(typeof(FilesSearchedMessage))]
[JsonSerializable(typeof(FilesCreatedMessage))]
[JsonSerializable(typeof(FilesRenamedMessage))]
[JsonSerializable(typeof(FilesDeletedMessage))]
[JsonSerializable(typeof(HostResourceResultMessage))]
[JsonSerializable(typeof(HostPreviewDocumentMessage))]
[JsonSerializable(typeof(PreviewSavedMessage))]
[JsonSerializable(typeof(PreviewSaveFailedMessage))]
[JsonSerializable(typeof(PreviewLoadedMessage))]
[JsonSerializable(typeof(PreviewRequestedMessage))]
public sealed partial class FileJsonContext : JsonSerializerContext;
