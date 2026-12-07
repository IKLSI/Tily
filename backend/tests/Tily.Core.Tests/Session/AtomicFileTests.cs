using Tily.Core.Session;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Session;

public sealed class AtomicFileTests : IDisposable
{
    private readonly TemporaryDirectory _directory = new(create: true);

    [MacFact]
    public void Write_WhenFileExists_ThenReplacesContentWithoutLeavingTemporaryFile()
    {
        var filePath = Path.Combine(_directory.Path, "réglages.json");
        File.WriteAllText(filePath, "ancien");

        AtomicFile.Write(filePath, "nouveau");

        Assert.Equal("nouveau", File.ReadAllText(filePath));
        Assert.Equal([filePath], Directory.GetFiles(_directory.Path));
    }

    [MacFact]
    public void Write_WhenFileIsSymbolicLink_ThenKeepsLinkAndWritesTarget()
    {
        var target = Path.Combine(_directory.Path, "cible.json");
        var link = Path.Combine(_directory.Path, "lien.json");
        File.WriteAllText(target, "ancien");
        File.CreateSymbolicLink(link, target);

        AtomicFile.Write(link, "nouveau");

        Assert.NotNull(new FileInfo(link).LinkTarget);
        Assert.Equal("nouveau", File.ReadAllText(target));
    }

    [MacFact]
    public void Write_WhenFileHasRestrictedMode_ThenKeepsMode()
    {
        var filePath = Path.Combine(_directory.Path, "secret.json");
        File.WriteAllText(filePath, "ancien");
        File.SetUnixFileMode(filePath, UnixFileMode.UserRead | UnixFileMode.UserWrite);

        AtomicFile.Write(filePath, "nouveau");

        Assert.Equal(UnixFileMode.UserRead | UnixFileMode.UserWrite, File.GetUnixFileMode(filePath));
    }

    public void Dispose() => _directory.Dispose();
}
