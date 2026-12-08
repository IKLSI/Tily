using System.Text.Json.Serialization;
using Tily.Core.Clone;

namespace Tily.Host.Bridge;

public sealed record CloneSuggestedMessage(int Request, string? Address) : IBridgeMessage
{
    public string Type => "clone.suggested";
}

public sealed record ClonePlannedMessage(int Request, ClonePlanModel Plan, IReadOnlyList<string> Roots) : IBridgeMessage
{
    public string Type => "clone.planned";
}

public sealed record CloneProgressMessage(int Request, string Message) : IBridgeMessage
{
    public string Type => "clone.progress";
}

public sealed record CloneDoneMessage(int Request, string Path, string Name, string? Install, string? Claude) : IBridgeMessage
{
    public string Type => "clone.done";
}

public sealed record CloneFailedMessage(int Request, string Message, string? Output) : IBridgeMessage
{
    public string Type => "clone.failed";
}

[JsonSerializable(typeof(CloneSuggestedMessage))]
[JsonSerializable(typeof(ClonePlannedMessage))]
[JsonSerializable(typeof(CloneProgressMessage))]
[JsonSerializable(typeof(CloneDoneMessage))]
[JsonSerializable(typeof(CloneFailedMessage))]
public sealed partial class CloneJsonContext : JsonSerializerContext;
