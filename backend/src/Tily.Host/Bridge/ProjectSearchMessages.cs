using System.Text.Json.Serialization;
using Tily.Core.Files;

namespace Tily.Host.Bridge;

public sealed record FilesGrepResultMessage(int Request, string Path, string Root, IReadOnlyList<ProjectMatchModel> Matches, bool Truncated, string? Error) : IBridgeMessage
{
    public string Type => "files.grepResult";
}

[JsonSerializable(typeof(FilesGrepResultMessage))]
public sealed partial class ProjectSearchJsonContext : JsonSerializerContext;
