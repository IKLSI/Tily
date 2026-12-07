using Tily.Core.Session;
using Xunit;

namespace Tily.Core.Tests.Session;

public sealed class SessionValidatorGroupsTests
{
    private static WorkspaceModel Workspace(string name, string? group = null)
    {
        var workspace = SessionFactory.Workspace(name, "/tmp", "zsh");
        workspace.Group = group;
        return workspace;
    }

    private static SessionModel SessionOf(params WorkspaceModel[] workspaces) =>
        new() { Workspaces = workspaces.ToList(), Active = workspaces[0].Id };

    [Fact]
    public void ValidateAndNormalize_WhenSessionHasNoGroups_ThenIsValid()
    {
        var session = SessionOf(Workspace("a"), Workspace("b"));

        Assert.True(SessionValidator.ValidateAndNormalize(session).IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenWorkspacesShareAGroup_ThenKeepsGroupAndColor()
    {
        var session = SessionOf(Workspace("a", "g1"), Workspace("b", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Front", Color = "#ff0000" });

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Single(session.Groups);
        Assert.Equal("#ff0000", session.Groups[0].Color);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupIdIsDuplicated_ThenFails()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "A" });
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "B" });

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Groupes de workspaces invalides.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupNameIsTooLong_ThenFails()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = new string('x', SessionLimits.MaxGroupNameLength + 1) });

        Assert.False(SessionValidator.ValidateAndNormalize(session).IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenWorkspaceReferencesUnknownGroup_ThenDetachesIt()
    {
        var session = SessionOf(Workspace("a", "fantome"));

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Null(session.Workspaces[0].Group);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupHasNoMember_ThenRemovesIt()
    {
        var session = SessionOf(Workspace("a"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Vide" });

        SessionValidator.ValidateAndNormalize(session);

        Assert.Empty(session.Groups);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupMembersAreSeparated_ThenGathersThem()
    {
        var session = SessionOf(Workspace("a", "g1"), Workspace("libre"), Workspace("b", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Front" });

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal(["a", "b", "libre"], session.Workspaces.Select(workspace => workspace.Name));
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupColorIsInvalid_ThenClearsIt()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Front", Color = "rouge" });

        SessionValidator.ValidateAndNormalize(session);

        Assert.Null(session.Groups[0].Color);
    }

    [Fact]
    public void ValidateAndNormalize_WhenThereAreMoreGroupsThanAllowed_ThenFails()
    {
        var session = SessionOf(Workspace("a", "g0"));
        for (var index = 0; index <= SessionLimits.MaxGroups; index++)
        {
            session.Groups.Add(new WorkspaceGroupModel { Id = $"g{index}", Name = "G" });
        }

        Assert.Equal("Groupes de workspaces invalides.", SessionValidator.ValidateAndNormalize(session).Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupIdIsEmpty_ThenFails()
    {
        var session = SessionOf(Workspace("a", ""));
        session.Groups.Add(new WorkspaceGroupModel { Id = "", Name = "A" });

        Assert.False(SessionValidator.ValidateAndNormalize(session).IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupIdIsTooLong_ThenFails()
    {
        var id = new string('x', SessionLimits.MaxGroupIdLength + 1);
        var session = SessionOf(Workspace("a", id));
        session.Groups.Add(new WorkspaceGroupModel { Id = id, Name = "A" });

        Assert.False(SessionValidator.ValidateAndNormalize(session).IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupNameIsNull_ThenFails()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = null! });

        Assert.False(SessionValidator.ValidateAndNormalize(session).IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGroupsAreInterleaved_ThenGathersEachGroup()
    {
        var session = SessionOf(Workspace("a1", "A"), Workspace("b1", "B"), Workspace("a2", "A"), Workspace("b2", "B"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "A", Name = "A" });
        session.Groups.Add(new WorkspaceGroupModel { Id = "B", Name = "B" });

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal(["a1", "a2", "b1", "b2"], session.Workspaces.Select(workspace => workspace.Name));
    }

    [Fact]
    public void ValidateAndNormalize_WhenClosedTabHasValidWorkspaceGroup_ThenKeepsItWithNormalizedColor()
    {
        var session = SessionOf(Workspace("a"));
        session.Closed.Add(ClosedTab(new WorkspaceGroupModel { Id = "g1", Name = "Front", Color = "#ABC" }));

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal("#aabbcc", session.Closed[0].WorkspaceGroup!.Color);
    }

    [Fact]
    public void ValidateAndNormalize_WhenClosedTabWorkspaceGroupIsInvalid_ThenDropsIt()
    {
        var session = SessionOf(Workspace("a"));
        session.Closed.Add(ClosedTab(new WorkspaceGroupModel { Id = "", Name = "Front" }));

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Null(session.Closed[0].WorkspaceGroup);
    }

    private static ClosedTabModel ClosedTab(WorkspaceGroupModel group)
    {
        var source = SessionFactory.Workspace("ferme", "/tmp", "zsh");
        return new ClosedTabModel
        {
            WorkspaceId = source.Id,
            WorkspaceName = source.Name,
            Tab = source.Tabs[0],
            WorkspaceGroup = group
        };
    }
}
