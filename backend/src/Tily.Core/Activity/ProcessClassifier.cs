using Tily.Core.Terminal;

namespace Tily.Core.Activity;

public static class ProcessClassifier
{
    private const string AgentCommand = "agent-command";

    private static readonly HashSet<string> AgentNames = new(StringComparer.Ordinal) { "claude", "codex" };
    private static readonly HashSet<string> CommandShells = new(StringComparer.Ordinal) { "zsh", "bash", "sh" };

    public static IReadOnlyList<(ProcessEntryModel Process, int Depth, string Category)> ClassifyPane(ProcessSnapshotIndex index, IReadOnlyCollection<int> paneProcessIds)
    {
        var members = new List<ProcessEntryModel>(paneProcessIds.Count);
        var memberIds = new HashSet<int>();
        foreach (var processId in paneProcessIds)
        {
            if (index.Find(processId) is { } process && memberIds.Add(process.Id))
            {
                members.Add(process);
            }
        }

        var roots = members.Where(process => !memberIds.Contains(process.ParentId) || process.ParentId == process.Id).ToList();
        var result = new List<(ProcessEntryModel, int, string)>();
        var visited = new HashSet<int>();
        foreach (var root in roots)
        {
            Visit(root, 0, ProcessCategory.Terminal);
        }

        return result;

        void Visit(ProcessEntryModel process, int depth, string inherited)
        {
            if (!visited.Add(process.Id))
            {
                return;
            }

            var category = CategoryOf(process.Name, inherited);
            result.Add((process, depth, category == AgentCommand ? ProcessCategory.Claude : category));
            foreach (var child in index.ChildrenOf(process.Id))
            {
                if (memberIds.Contains(child.Id) && child.ParentId != child.Id)
                {
                    Visit(child, depth + 1, category);
                }
            }
        }
    }

    public static IReadOnlyList<(ProcessEntryModel Process, int Depth, string Category)> ClassifyHost(
        ProcessSnapshotIndex index,
        int hostProcessId,
        IReadOnlySet<int> excludedProcessIds)
    {
        var result = new List<(ProcessEntryModel, int, string)>();
        var visited = new HashSet<int>();
        if (index.Find(hostProcessId) is { } host)
        {
            Visit(host, 0);
        }

        return result;

        void Visit(ProcessEntryModel process, int depth)
        {
            if (excludedProcessIds.Contains(process.Id) || !visited.Add(process.Id))
            {
                return;
            }

            result.Add((process, depth, depth == 0 ? ProcessCategory.App : ProcessCategory.Other));
            foreach (var child in index.ChildrenOf(process.Id))
            {
                Visit(child, depth + 1);
            }
        }
    }

    private static string CategoryOf(string name, string inherited)
    {
        if (AgentNames.Contains(name))
        {
            return ProcessCategory.Claude;
        }

        if (inherited == ProcessCategory.Terminal || inherited == AgentCommand)
        {
            return inherited;
        }

        return CommandShells.Contains(name) ? AgentCommand : ProcessCategory.Mcp;
    }
}
