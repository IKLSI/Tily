using Tily.Core.Context;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Context;

public sealed class CommandLocatorTests : IDisposable
{
    private readonly TemporaryDirectory _folder = new("tily-commande", create: true);

    [Fact]
    public void Find_WhenNameInPath_ThenFound()
    {
        File.WriteAllText(Path.Combine(_folder.Path, "editeur"), "#!/bin/sh");

        Assert.NotNull(CommandLocator.Find("editeur", $"/absent{Path.PathSeparator}{_folder.Path}"));
    }

    [Fact]
    public void Find_WhenNameInPath_ThenReturnsFullPath()
    {
        var editor = Path.Combine(_folder.Path, "editeur");
        File.WriteAllText(editor, "#!/bin/sh");

        Assert.Equal(editor, CommandLocator.Find("editeur", _folder.Path));
    }

    [Fact]
    public void Find_WhenNameMissingFromPath_ThenNotFound()
    {
        Assert.Null(CommandLocator.Find("editeur-introuvable-tily", _folder.Path));
    }

    [Fact]
    public void Find_WhenAbsolutePathQuoted_ThenChecksFile()
    {
        var editor = Path.Combine(_folder.Path, "dossier avec espace", "code");
        Directory.CreateDirectory(Path.GetDirectoryName(editor)!);

        var before = CommandLocator.Find($"\"{editor}\"", null);
        File.WriteAllText(editor, "x");

        Assert.Null(before);
        Assert.NotNull(CommandLocator.Find($"\"{editor}\"", null));
    }

    [Fact]
    public void Find_WhenRelativePathMissing_ThenNotFound()
    {
        var relative = Path.Combine("dossier-introuvable-tily", "editeur");

        Assert.Null(CommandLocator.Find(relative, _folder.Path));
    }

    public void Dispose() => _folder.Dispose();
}
