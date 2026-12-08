using System.Text.Json.Serialization;
using Tily.Core.Worktrees;

namespace Tily.Host.Bridge;

public sealed record WorktreeSourcesMessage(string Type, int Request, WorktreeSourcesModel Sources) : IBridgeMessage;

public sealed record WorktreesPlannedMessage(int Request, WorktreePlanModel Plan) : IBridgeMessage
{
    public string Type => "worktrees.planned";
}

public sealed record WorktreesListedMessage(int Request, string Root, IReadOnlyList<WorktreeModel> Worktrees) : IBridgeMessage
{
    public string Type => "worktrees.listed";
}

public sealed record WorktreesCreatedMessage(int Request, string Path, string Name, string Branch, string? Install, string? Claude) : IBridgeMessage
{
    public string Type => "worktrees.created";
}

public sealed record WorktreesDoneMessage(int Request, string Operation, string Message, IReadOnlyList<string> Warnings) : IBridgeMessage
{
    public string Type => "worktrees.done";
}

public sealed record WorktreesFailedMessage(int Request, string Operation, string Step, string Message, string? Output) : IBridgeMessage
{
    public string Type => "worktrees.failed";
}

[JsonSerializable(typeof(WorktreeSourcesMessage))]
[JsonSerializable(typeof(WorktreesPlannedMessage))]
[JsonSerializable(typeof(WorktreesListedMessage))]
[JsonSerializable(typeof(WorktreesCreatedMessage))]
[JsonSerializable(typeof(WorktreesDoneMessage))]
[JsonSerializable(typeof(WorktreesFailedMessage))]
public sealed partial class WorktreeJsonContext : JsonSerializerContext;
