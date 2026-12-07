using Tily.Core.Files;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Files;

public sealed class FileExplorerTests : IDisposable
{
    private readonly TemporaryDirectory _root = new("tily-files");

    public FileExplorerTests() => Directory.CreateDirectory(_root.Path);

    [Fact]
    public void List_WhenFolderHasEntries_ThenReturnsFoldersFirstSortedWithoutCase()
    {
        File.WriteAllText(Path.Combine(_root.Path, "b.txt"), string.Empty);
        File.WriteAllText(Path.Combine(_root.Path, "A.md"), string.Empty);
        File.WriteAllText(Path.Combine(_root.Path, ".env"), string.Empty);
        Directory.CreateDirectory(Path.Combine(_root.Path, "src"));
        Directory.CreateDirectory(Path.Combine(_root.Path, ".git"));

        var listing = FileExplorer.List(_root.Path);

        Assert.Null(listing.Error);
        Assert.Equal([".git", "src", ".env", "A.md", "b.txt"], listing.Entries.Select(entry => entry.Name));
    }

    [Fact]
    public void List_WhenFolderMissing_ThenReturnsEmptyWithFrenchError()
    {
        var missing = Path.Combine(_root.Path, "absent");

        var listing = FileExplorer.List(missing);

        Assert.Empty(listing.Entries);
        Assert.Equal($"Le dossier n’existe plus : {missing}", listing.Error);
    }

    [Fact]
    public void CreateFile_WhenNameFree_ThenCreatesEmptyFile()
    {
        var path = FileExplorer.CreateFile(_root.Path, "notes.txt");

        Assert.True(File.Exists(path));
    }

    [Fact]
    public void CreateFolder_WhenNameTaken_ThenRefusesInFrench()
    {
        File.WriteAllText(Path.Combine(_root.Path, "src"), string.Empty);

        var exception = Assert.Throws<InvalidOperationException>(() => FileExplorer.CreateFolder(_root.Path, "src"));

        Assert.Equal("« src » existe déjà dans ce dossier.", exception.Message);
    }

    [Theory]
    [InlineData("a/b")]
    [InlineData("..")]
    [InlineData("a:b")]
    [InlineData("ligne\nsuivante")]
    [InlineData("   ")]
    public void CreateFile_WhenNameInvalid_ThenRefuses(string name)
    {
        Assert.Throws<InvalidOperationException>(() => FileExplorer.CreateFile(_root.Path, name));
    }

    [Fact]
    public void Rename_WhenFolderCaseOnlyChange_ThenRenames()
    {
        var source = FileExplorer.CreateFolder(_root.Path, "docs");

        var target = FileExplorer.Rename(source, "Docs");

        Assert.Equal(["Docs"], new DirectoryInfo(_root.Path).EnumerateDirectories().Select(directory => directory.Name));
        Assert.Equal(Path.Combine(_root.Path, "Docs"), target);
    }

    [Fact]
    public void Rename_WhenTargetExists_ThenRefusesWithoutMoving()
    {
        var source = FileExplorer.CreateFile(_root.Path, "a.txt");
        FileExplorer.CreateFile(_root.Path, "b.txt");

        Assert.Throws<InvalidOperationException>(() => FileExplorer.Rename(source, "b.txt"));

        Assert.True(File.Exists(source));
    }

    [Fact]
    public void RecycleBinSend_WhenPathMissing_ThenRefusesInFrench()
    {
        var missing = Path.Combine(_root.Path, "absent.txt");

        var exception = Assert.Throws<InvalidOperationException>(() => RecycleBin.Send(missing));

        Assert.Equal($"L’élément n’existe plus : {missing}", exception.Message);
    }

    public void Dispose() => _root.Dispose();
}
