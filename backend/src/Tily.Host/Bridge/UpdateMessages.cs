using System.Text.Json.Serialization;
using Tily.Core.Updates;

namespace Tily.Host.Bridge;

public sealed record UpdateReleaseSummaryModel(string Version, string Name, IReadOnlyList<string> Notes, string Url, DateTimeOffset? PublishedAt, long Size, IReadOnlyList<ReleaseHistoryModel> Releases);

public sealed record UpdateStateMessage(
    string Current,
    string Status,
    UpdateReleaseSummaryModel? Release,
    long Received,
    long Total,
    string? Error,
    DateTimeOffset? CheckedAt,
    string? Blocked,
    string ReleasesPage) : IBridgeMessage
{
    public string Type => "update.state";
}

public sealed record UpdateHistoryMessage(IReadOnlyList<ReleaseHistoryModel> Releases) : IBridgeMessage
{
    public string Type => "update.history";
}

public sealed record UpdateHistoryFailedMessage(string Error) : IBridgeMessage
{
    public string Type => "update.history";
}

public sealed record UpdateRestartMessage : IBridgeMessage
{
    public string Type => "update.restart";
}

[JsonSerializable(typeof(UpdateStateMessage))]
[JsonSerializable(typeof(UpdateHistoryMessage))]
[JsonSerializable(typeof(UpdateHistoryFailedMessage))]
[JsonSerializable(typeof(UpdateRestartMessage))]
public sealed partial class UpdateJsonContext : JsonSerializerContext;
