using System.Text.Json.Serialization;

namespace Tily.Core.Agents;

[JsonConverter(typeof(JsonStringEnumConverter<AgentState>))]
public enum AgentState
{
    [JsonStringEnumMemberName("working")] Working,
    [JsonStringEnumMemberName("waiting")] Waiting,
    [JsonStringEnumMemberName("done")] Done,
    [JsonStringEnumMemberName("error")] Error,
    [JsonStringEnumMemberName("unknown")] Unknown
}

public sealed record PaneAgentModel(string PaneId, string Agent, AgentState State, string? Message, string? Detail = null)
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
    public bool Interrupted { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Tool { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? ContextTokens { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? ContextWindow { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
    public int Subagents { get; init; }
}

public sealed record PaneProbeModel(string PaneId, DateTime StartedAtUtc, IReadOnlyList<string> Processes, IReadOnlyList<int>? ProcessIds = null);

public sealed class AgentStateFileModel
{
    public string? Agent { get; set; }
    public string? State { get; set; }
    public string? Message { get; set; }
    public string? Detail { get; set; }
    public string? Tool { get; set; }
    public int? ContextTokens { get; set; }
    public int? ContextWindow { get; set; }
    public List<string>? Subagents { get; set; }
}

public sealed record AgentStateModel(string Agent, AgentState State, string? Message, string? Detail = null)
{
    public DateTime UpdatedAtUtc { get; init; }
    public string? Tool { get; init; }
    public int? ContextTokens { get; init; }
    public int? ContextWindow { get; init; }
    public int Subagents { get; init; }
}

public static class AgentContextWindow
{
    public const int Standard = 200_000;
    public const int Extended = 1_000_000;

    private const string ExtendedMarker = "[1m]";

    public static int ForModel(string? model) => model?.Contains(ExtendedMarker, StringComparison.OrdinalIgnoreCase) == true ? Extended : Standard;
}
