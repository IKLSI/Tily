using System.Text.Json;
using System.Text.Json.Serialization;
using Tily.Core.Agents;

namespace Tily.Host.Bridge;

public sealed record AgentStatesMessage(IReadOnlyList<PaneAgentModel> Panes) : IBridgeMessage
{
    public string Type => "agent.states";
}

public sealed record McpRequestMessage(string Id, string Tool, string? Pane, JsonElement? Arguments) : IBridgeMessage
{
    public string Type => "mcp.request";
}

public sealed record HostNotifyMessage(string Pane, IReadOnlyList<string> Lines, string? Sound, bool Bounce, bool Toast) : IBridgeMessage
{
    public string Type => "host.notify";
}

public sealed record HostBounceMessage : IBridgeMessage
{
    public string Type => "host.bounce";
}

[JsonSerializable(typeof(AgentStatesMessage))]
[JsonSerializable(typeof(McpRequestMessage))]
[JsonSerializable(typeof(HostNotifyMessage))]
[JsonSerializable(typeof(HostBounceMessage))]
public sealed partial class AgentJsonContext : JsonSerializerContext;
