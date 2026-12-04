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
    public void Validate_WhenSessionHasNoGroups_ThenIsValid()
    {
        var session = SessionOf(Workspace("a"), Workspace("b"));

        Assert.True(SessionValidator.Validate(session).IsValid);
    }

    [Fact]
    public void Validate_WhenWorkspacesShareAGroup_ThenKeepsGroupAndColor()
    {
        var session = SessionOf(Workspace("a", "g1"), Workspace("b", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Front", Color = "#ff0000" });

        var result = SessionValidator.Validate(session);

        Assert.True(result.IsValid);
        Assert.Single(session.Groups);
        Assert.Equal("#ff0000", session.Groups[0].Color);
    }

    [Fact]
    public void Validate_WhenGroupIdIsDuplicated_ThenFails()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "A" });
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "B" });

        var result = SessionValidator.Validate(session);

        Assert.Equal("Groupes de workspaces invalides.", result.Error);
    }

    [Fact]
    public void Validate_WhenGroupNameIsTooLong_ThenFails()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = new string('x', SessionLimits.MaxGroupNameLength + 1) });

        Assert.False(SessionValidator.Validate(session).IsValid);
    }

    [Fact]
    public void Validate_WhenWorkspaceReferencesUnknownGroup_ThenDetachesIt()
    {
        var session = SessionOf(Workspace("a", "fantome"));

        var result = SessionValidator.Validate(session);

        Assert.True(result.IsValid);
        Assert.Null(session.Workspaces[0].Group);
    }

    [Fact]
    public void Validate_WhenGroupHasNoMember_ThenRemovesIt()
    {
        var session = SessionOf(Workspace("a"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Vide" });

        SessionValidator.Validate(session);

        Assert.Empty(session.Groups);
    }

    [Fact]
    public void Validate_WhenGroupMembersAreSeparated_ThenGathersThem()
    {
        var session = SessionOf(Workspace("a", "g1"), Workspace("libre"), Workspace("b", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Front" });

        SessionValidator.Validate(session);

        Assert.Equal(["a", "b", "libre"], session.Workspaces.Select(workspace => workspace.Name));
    }

    [Fact]
    public void Validate_WhenGroupColorIsInvalid_ThenClearsIt()
    {
        var session = SessionOf(Workspace("a", "g1"));
        session.Groups.Add(new WorkspaceGroupModel { Id = "g1", Name = "Front", Color = "rouge" });

        SessionValidator.Validate(session);

        Assert.Null(session.Groups[0].Color);
    }
}
