using Tily.Core.Activity;
using Tily.Core.Terminal;
using Xunit;

namespace Tily.Core.Tests.Activity;

public sealed class ProcessClassifierTests
{
    private const uint NoTerminal = 0xFFFFFFFF;

    private static ProcessEntryModel Entry(int id, int parentId, string name) => new(id, parentId, NoTerminal, name);

    private static string CategoryOf(IReadOnlyList<ProcessEntryModel> snapshot, int processId) =>
        ProcessClassifier.ClassifyPane(new ProcessSnapshotIndex(snapshot), snapshot.Select(entry => entry.Id).ToList()).Single(entry => entry.Process.Id == processId).Category;

    private static readonly IReadOnlyList<ProcessEntryModel> AgentPane =
        [Entry(10, 1, "zsh"), Entry(11, 10, "claude"), Entry(12, 11, "zsh"), Entry(13, 11, "node"), Entry(14, 12, "pnpm")];

    [Theory]
    [InlineData(10, ProcessCategory.Terminal)]
    [InlineData(11, ProcessCategory.Claude)]
    [InlineData(12, ProcessCategory.Claude)]
    [InlineData(13, ProcessCategory.Mcp)]
    [InlineData(14, ProcessCategory.Claude)]
    public void ClassifyPane_WhenAgentPane_ThenCategoryFollowsPositionInTree(int processId, string expected)
    {
        var category = CategoryOf(AgentPane, processId);

        Assert.Equal(expected, category);
    }

    [Fact]
    public void ClassifyPane_WhenNoAgent_ThenProgramIsTerminal()
    {
        IReadOnlyList<ProcessEntryModel> snapshot = [Entry(10, 1, "zsh"), Entry(11, 10, "vim")];

        var category = CategoryOf(snapshot, 11);

        Assert.Equal(ProcessCategory.Terminal, category);
    }

    [Fact]
    public void ClassifyHost_WhenPaneProcessesExcluded_ThenKeepsHostAndOtherChildren()
    {
        IReadOnlyList<ProcessEntryModel> snapshot = [Entry(1, 0, "Tily"), Entry(2, 1, "tily-pty"), Entry(3, 1, "helper")];

        var result = ProcessClassifier.ClassifyHost(new ProcessSnapshotIndex(snapshot), 1, new HashSet<int> { 2 });

        Assert.Equal([(1, ProcessCategory.App), (3, ProcessCategory.Other)], result.Select(entry => (entry.Process.Id, entry.Category)));
    }
}
