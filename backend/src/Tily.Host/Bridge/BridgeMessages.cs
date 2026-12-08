using System.Text.Json.Serialization;
using Tily.Core.Agents;
using Tily.Core.Context;
using Tily.Core.Projects;
using Tily.Core.Settings;

namespace Tily.Host.Bridge;

public sealed record ErrorMessage(string? Pane, string? Message) : IBridgeMessage
{
    public string Type => "error";
}

public sealed record RequestFailedMessage(string Type, int Request, string Error) : IBridgeMessage;

public sealed record AgentJoinMessage(string Pane) : IBridgeMessage
{
    public string Type => "agent.join";
}

public sealed record ProjectsListedMessage(string Root, IReadOnlyList<ProjectModel> Projects, string? Error) : IBridgeMessage
{
    public string Type => "projects.listed";
}

public sealed record ContextResultMessage(string Pane, string Path, GitContextModel Git) : IBridgeMessage
{
    public string Type => "context.result";
}

[JsonSerializable(typeof(BridgeCommandModel))]
[JsonSerializable(typeof(SessionSaveCommandModel))]
[JsonSerializable(typeof(TextSaveCommandModel))]
[JsonSerializable(typeof(SettingsModel))]
[JsonSerializable(typeof(NotificationSettingsModel))]
[JsonSerializable(typeof(ErrorMessage))]
[JsonSerializable(typeof(RequestFailedMessage))]
[JsonSerializable(typeof(AgentJoinMessage))]
[JsonSerializable(typeof(ProjectsListedMessage))]
[JsonSerializable(typeof(ContextResultMessage))]
public sealed partial class BridgeJsonContext : JsonSerializerContext;
