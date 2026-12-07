using System.Text.Json;
using Tily.Core.Session;
using Xunit;

namespace Tily.Core.Tests.Session;

public sealed class SessionValidatorFixturesTests
{
    private static readonly JsonSerializerOptions Options = new() { PropertyNameCaseInsensitive = true };

    public static IEnumerable<object[]> FixtureFiles() =>
        Directory.GetFiles(Path.Combine(AppContext.BaseDirectory, "fixtures", "session-groups"), "*.json")
            .Order()
            .Select(file => new object[] { Path.GetFileName(file) });

    [Theory]
    [MemberData(nameof(FixtureFiles))]
    public void ValidateAndNormalize_WhenFixtureIsApplied_ThenGroupsAndWorkspacesMatchExpected(string fileName)
    {
        var fixture = JsonSerializer.Deserialize<GroupFixture>(
            File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures", "session-groups", fileName)), Options)!;
        var session = new SessionModel
        {
            Active = fixture.Input.Active,
            Groups = fixture.Input.Groups.Select(group => new WorkspaceGroupModel { Id = group.Id, Name = group.Name }).ToList(),
            Workspaces = fixture.Input.Workspaces.Select(entry =>
            {
                var workspace = SessionFactory.Workspace(entry.Id, "/tmp", "zsh");
                workspace.Id = entry.Id;
                workspace.Group = entry.Group;
                return workspace;
            }).ToList(),
        };

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal(fixture.Expected.Groups, session.Groups.Select(group => group.Id));
        Assert.Equal(
            fixture.Expected.Workspaces.Select(entry => (entry.Id, entry.Group)),
            session.Workspaces.Select(workspace => (workspace.Id, workspace.Group)));
    }

    private sealed record GroupEntry(string Id, string Name);

    private sealed record WorkspaceEntry(string Id, string? Group);

    private sealed record FixtureInput(string Active, List<GroupEntry> Groups, List<WorkspaceEntry> Workspaces);

    private sealed record FixtureExpected(List<string> Groups, List<WorkspaceEntry> Workspaces);

    private sealed record GroupFixture(string Name, FixtureInput Input, FixtureExpected Expected);
}
