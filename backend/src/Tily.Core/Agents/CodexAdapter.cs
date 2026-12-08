namespace Tily.Core.Agents;

public sealed class CodexAdapter : IAgentAdapter
{
    public string Id => CodexHooksInstaller.Agent;

    public PaneAgentModel? Detect(PaneProbeModel probe, AgentStateModel? reported) =>
        reported is not null && reported.Agent == Id
            ? new PaneAgentModel(probe.PaneId, Id, reported.State, reported.Message, reported.Detail)
            : probe.Processes.Contains(Id, StringComparer.OrdinalIgnoreCase)
                ? new PaneAgentModel(probe.PaneId, Id, AgentState.Unknown, null)
                : null;
}
