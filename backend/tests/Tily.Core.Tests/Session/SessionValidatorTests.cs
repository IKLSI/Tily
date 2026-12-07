using Tily.Core.Session;
using Xunit;

namespace Tily.Core.Tests.Session;

public sealed class SessionValidatorTests
{
    [Fact]
    public void ValidateAndNormalize_WhenInitialSession_ThenIsValid()
    {
        var session = SessionFactory.Initial();

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenNoWorkspaceAndNoActive_ThenIsValid()
    {
        var session = new SessionModel { Active = string.Empty };

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
    }

    [Fact]
    public void ValidateAndNormalize_WhenNoWorkspaceButActiveSet_ThenFails()
    {
        var session = new SessionModel { Active = "fantome" };

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Workspace actif invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenClosedTabHasUnknownActivePane_ThenFails()
    {
        var session = SessionFactory.Initial();
        var closedTab = SessionFactory.Tab("/Users/moi", "zsh");
        closedTab.Active = "inconnu";
        session.Closed.Add(new ClosedTabModel { WorkspaceId = session.Active, WorkspaceName = "Général", Index = 0, Tab = closedTab });

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Pane actif invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenOwnerGiven_ThenKeepsIt()
    {
        var session = SessionFactory.Initial();
        var tab = session.Workspaces[0].Tabs[0];
        tab.Owner = "pane-de-claude";
        tab.Tree.Pane!.Owner = "pane-de-claude";

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal("pane-de-claude", tab.Owner);
        Assert.Equal("pane-de-claude", tab.Tree.Pane.Owner);
    }

    [Theory]
    [InlineData(" ")]
    [InlineData("pane-dont-l-identifiant-depasse-largement-les-soixante-quatre-caracteres")]
    public void ValidateAndNormalize_WhenOwnerBlankOrTooLong_ThenDropsItWithoutFailing(string owner)
    {
        var session = SessionFactory.Initial();
        var tab = session.Workspaces[0].Tabs[0];
        tab.Owner = owner;
        tab.Tree.Pane!.Owner = owner;

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Null(tab.Owner);
        Assert.Null(tab.Tree.Pane.Owner);
    }

    [Fact]
    public void ValidateAndNormalize_WhenFavoriteEmpty_ThenFails()
    {
        var session = SessionFactory.Initial();
        session.Favorites.Add(" ");

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.False(result.IsValid);
        Assert.Equal("Favoris invalides.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenFavoritesDuplicated_ThenKeepsOne()
    {
        var session = SessionFactory.Initial();
        session.Favorites.AddRange(["split-x", "split-x", "new-tab"]);

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal(["split-x", "new-tab"], session.Favorites);
    }

    [Fact]
    public void ValidateAndNormalize_WhenMoreClosedTabsThanLimit_ThenKeepsMostRecent()
    {
        var session = SessionFactory.Initial();
        for (var index = 0; index <= SessionLimits.MaxClosedTabs; index++)
        {
            session.Closed.Add(new ClosedTabModel { WorkspaceId = session.Active, WorkspaceName = "Général", Index = index, Tab = SessionFactory.Tab("/Users/moi", "zsh") });
        }

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal(SessionLimits.MaxClosedTabs, session.Closed.Count);
        Assert.Equal(SessionLimits.MaxClosedTabs, session.Closed[^1].Index);
    }

    [Fact]
    public void ValidateAndNormalize_WhenNull_ThenFails()
    {
        var result = SessionValidator.ValidateAndNormalize(null);

        Assert.False(result.IsValid);
        Assert.Equal("Format de session incorrect.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenActiveWorkspaceUnknown_ThenFails()
    {
        var session = SessionFactory.Initial();
        session.Active = "inconnu";

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Workspace actif invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenActivePaneUnknown_ThenFails()
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Tabs[0].Active = "inconnu";

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Pane actif invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenSplitRatioOutOfRange_ThenFails()
    {
        var session = SessionFactory.Initial();
        var tab = session.Workspaces[0].Tabs[0];
        var leaf = tab.Tree;
        tab.Tree = new SplitNodeModel { Axis = "x", Ratio = 0.95, A = leaf, B = new SplitNodeModel { Pane = SessionFactory.Pane("/Users/moi", "zsh") } };

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Split invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenTreeTooDeep_ThenFails()
    {
        var session = SessionFactory.Initial();
        var tab = session.Workspaces[0].Tabs[0];
        var node = tab.Tree;
        for (var depth = 0; depth <= SessionLimits.MaxDepth; depth++)
        {
            node = new SplitNodeModel { Axis = "y", Ratio = 0.5, A = node, B = new SplitNodeModel { Pane = SessionFactory.Pane("/Users/moi", "zsh") } };
        }

        tab.Tree = node;

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Disposition invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenSidebarOutOfRange_ThenClampsIt()
    {
        var session = SessionFactory.Initial();
        session.Sidebar = 10;

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal(SessionLimits.MinSidebarWidth, session.Sidebar);
    }

    [Fact]
    public void ValidateAndNormalize_WhenPanelUnknown_ThenFallsBackToFiles()
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Tabs[0].Panel = "inconnu";

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Null(session.Workspaces[0].Tabs[0].Panel);
    }

    [Fact]
    public void ValidateAndNormalize_WhenPanelGit_ThenKeepsIt()
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Tabs[0].Panel = "git";

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("git", session.Workspaces[0].Tabs[0].Panel);
    }

    [Fact]
    public void ValidateAndNormalize_WhenWorkspaceNoteWithinLimit_ThenKeepsIt()
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Note = "Port de l’API : 5123";

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal("Port de l’API : 5123", session.Workspaces[0].Note);
    }

    [Theory]
    [InlineData("#A98FC9", "#a98fc9")]
    [InlineData("violet", null)]
    public void ValidateAndNormalize_WhenWorkspaceColor_ThenNormalizesOrDropsIt(string color, string? expected)
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Color = color;

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal(expected, session.Workspaces[0].Color);
    }

    [Theory]
    [InlineData("#C98FA5", "#c98fa5")]
    [InlineData("rose", null)]
    public void ValidateAndNormalize_WhenTabColor_ThenNormalizesOrDropsIt(string color, string? expected)
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Tabs[0].Color = color;

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.True(result.IsValid);
        Assert.Equal(expected, session.Workspaces[0].Tabs[0].Color);
    }

    [Fact]
    public void ValidateAndNormalize_WhenWorkspaceNoteTooLong_ThenFails()
    {
        var session = SessionFactory.Initial();
        session.Workspaces[0].Note = new string('a', SessionLimits.MaxNoteChars + 1);

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Note du workspace trop longue.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenClosedTabWorkspaceNoteTooLong_ThenFails()
    {
        var session = SessionFactory.Initial();
        var closedTab = SessionFactory.Tab("/Users/moi", "zsh");
        session.Closed.Add(new ClosedTabModel { WorkspaceId = "ferme", WorkspaceName = "Fermé", Index = 0, Tab = closedTab, WorkspaceNote = new string('a', SessionLimits.MaxNoteChars + 1) });

        var result = SessionValidator.ValidateAndNormalize(session);

        Assert.Equal("Onglet fermé invalide.", result.Error);
    }

    [Fact]
    public void ValidateAndNormalize_WhenExplorerWidthOutOfRange_ThenClampsIt()
    {
        var session = SessionFactory.Initial();
        session.ExplorerWidth = 5000;

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal(SessionLimits.MaxExplorerWidth, session.ExplorerWidth);
    }

    [Fact]
    public void ValidateAndNormalize_WhenGitGraphMissing_ThenUsesDefaultLayout()
    {
        var session = SessionFactory.Initial();
        session.GitGraph = null;

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal((SessionLimits.DefaultGitLabelsWidth, true, true), (session.GitGraph?.LabelsWidth, session.GitGraph?.AuthorShown, session.GitGraph?.ReferencesOpen));
    }

    [Fact]
    public void ValidateAndNormalize_WhenGitGraphWidthsOutOfRange_ThenClampsThem()
    {
        var session = SessionFactory.Initial();
        session.GitGraph = new GitGraphLayoutModel { ReferencesWidth = 10, LabelsWidth = 5000, GraphWidth = -3, AuthorShown = false };

        SessionValidator.ValidateAndNormalize(session);

        Assert.Equal(
            (SessionLimits.MinGitReferencesWidth, SessionLimits.MaxGitColumnWidth, SessionLimits.MinGitColumnWidth, false),
            (session.GitGraph?.ReferencesWidth, session.GitGraph?.LabelsWidth, session.GitGraph?.GraphWidth, session.GitGraph?.AuthorShown));
    }
}
