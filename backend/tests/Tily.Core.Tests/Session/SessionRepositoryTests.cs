using Tily.Core.Session;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Session;

public sealed class SessionRepositoryTests : IDisposable
{
    private readonly TemporaryDirectory _directory = new();

    [Fact]
    public void Load_WhenNoFile_ThenReturnsNothingWithoutError()
    {
        var repository = new SessionRepository(_directory.Path);

        var loaded = repository.Load();

        Assert.Null(loaded.Session);
        Assert.Null(loaded.Error);
    }

    [Fact]
    public void Save_WhenReloaded_ThenRoundTripsTheSession()
    {
        var repository = new SessionRepository(_directory.Path);
        var session = SessionFactory.Initial();
        session.Workspaces[0].Name = "Projet A";

        var saved = repository.Save(session);
        var loaded = repository.Load().Session;

        Assert.True(saved.IsValid);
        Assert.NotNull(loaded);
        Assert.Equal("Projet A", loaded!.Workspaces[0].Name);
        Assert.Equal(session.Workspaces[0].Tabs[0].Tree.Pane!.Id, loaded.Workspaces[0].Tabs[0].Tree.Pane!.Id);
    }

    [Fact]
    public void Save_WhenReloaded_ThenKeepsTheAgentOwnerOfTabsAndPanes()
    {
        var repository = new SessionRepository(_directory.Path);
        var session = SessionFactory.Initial();
        var tab = session.Workspaces[0].Tabs[0];
        tab.Owner = "pane-de-claude";
        tab.Tree.Pane!.Owner = "pane-de-claude";

        repository.Save(session);
        var loaded = repository.Load().Session!.Workspaces[0].Tabs[0];

        Assert.Equal("pane-de-claude", loaded.Owner);
        Assert.Equal("pane-de-claude", loaded.Tree.Pane!.Owner);
    }

    [Fact]
    public void Save_WhenInvalid_ThenRefusesAndKeepsPreviousFile()
    {
        var repository = new SessionRepository(_directory.Path);
        repository.Save(SessionFactory.Initial());
        var invalid = SessionFactory.Initial();
        invalid.Active = "inconnu";

        var result = repository.Save(invalid);

        Assert.False(result.IsValid);
        Assert.NotNull(repository.Load().Session);
    }

    [Fact]
    public void Load_WhenFileCorrupted_ThenQuarantinesItAndReportsError()
    {
        var repository = new SessionRepository(_directory.Path);
        File.WriteAllText(repository.FilePath, "{ pas du json");

        var loaded = repository.Load();

        Assert.Null(loaded.Session);
        Assert.Contains("copie conservée", loaded.Error);
        Assert.False(File.Exists(repository.FilePath));
        Assert.Single(Directory.GetFiles(_directory.Path, "session.corrompu-*.json"));
    }

    [MacFact]
    public void Load_WhenFileEmptiedAfterTwoSaves_ThenRestoresPreviousSave()
    {
        var repository = new SessionRepository(_directory.Path);
        var first = SessionFactory.Initial();
        first.Workspaces[0].Name = "Avant-dernier";
        repository.Save(first);
        var second = SessionFactory.Initial();
        second.Workspaces[0].Name = "Dernier";
        repository.Save(second);
        File.WriteAllText(repository.FilePath, string.Empty);

        var loaded = repository.Load();

        Assert.Equal("Avant-dernier", loaded.Session!.Workspaces[0].Name);
        Assert.Contains("L’avant-dernier enregistrement de la session a été restauré.", loaded.Error);
        Assert.Single(Directory.GetFiles(_directory.Path, "session.corrompu-*.json"));
    }

    [MacFact]
    public void Save_WhenPreviousCopyReadOnly_ThenStillWritesTheSession()
    {
        var repository = new SessionRepository(_directory.Path);
        repository.Save(SessionFactory.Initial());
        var previous = Path.Combine(_directory.Path, SessionRepository.PreviousFileName);
        File.WriteAllText(previous, "{}");
        File.SetAttributes(previous, FileAttributes.ReadOnly);
        var session = SessionFactory.Initial();
        session.Workspaces[0].Name = "Après";

        var result = repository.Save(session);
        File.SetAttributes(previous, FileAttributes.Normal);

        Assert.True(result.IsValid);
        Assert.Equal("Après", repository.Load().Session!.Workspaces[0].Name);
    }

    [Fact]
    public void Load_WhenSessionInvalid_ThenQuarantinesItWithTheValidationError()
    {
        var repository = new SessionRepository(_directory.Path);
        File.WriteAllText(repository.FilePath, """{ "version": 2, "workspaces": [], "active": "fantome" }""");

        var loaded = repository.Load();

        Assert.Null(loaded.Session);
        Assert.Contains("Workspace actif invalide.", loaded.Error);
        Assert.Single(Directory.GetFiles(_directory.Path, "session.corrompu-*.json"));
    }

    [Fact]
    public void Load_WhenFileLocked_ThenOpensRescueSessionWithUnreadableReason()
    {
        var repository = new SessionRepository(_directory.Path);
        repository.Save(SessionFactory.Initial());
        SessionLoadResultModel loaded;

        using (new FileStream(repository.FilePath, FileMode.Open, FileAccess.ReadWrite, FileShare.None))
        {
            loaded = repository.Load();
        }

        Assert.Null(loaded.Session);
        Assert.Contains("Fichier de session illisible.", loaded.Error);
    }

    public void Dispose() => _directory.Dispose();
}
