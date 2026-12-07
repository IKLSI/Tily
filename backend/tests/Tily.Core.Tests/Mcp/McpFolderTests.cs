using Tily.Core.Mcp;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Mcp;

public sealed class McpFolderTests : IDisposable
{
    private readonly TemporaryDirectory _directory = new(child: "Projet été");

    public McpFolderTests() => Directory.CreateDirectory(Path.Combine(_directory.Path, "api"));

    [Fact]
    public void Resolve_WhenRelative_ThenFullPathFromCurrentDirectory()
    {
        var folder = McpFolder.Resolve("api", _directory.Path);

        Assert.Equal(Path.Combine(_directory.Path, "api"), folder);
    }

    [MacFact]
    public void Resolve_WhenTrailingSeparator_ThenTrimmed()
    {
        var folder = McpFolder.Resolve(Path.Combine(_directory.Path, "api") + Path.DirectorySeparatorChar, "/");

        Assert.Equal(Path.Combine(_directory.Path, "api"), folder);
    }

    [MacFact]
    public void Resolve_WhenDriveRoot_ThenKeepsTheSeparator()
    {
        var folder = McpFolder.Resolve("/", _directory.Path);

        Assert.Equal("/", folder);
    }

    [Fact]
    public void Resolve_WhenMissing_ThenFailsInFrench()
    {
        var error = Assert.Throws<InvalidOperationException>(() => McpFolder.Resolve("absent", _directory.Path));

        Assert.Equal($"Dossier introuvable : {Path.Combine(_directory.Path, "absent")}.", error.Message);
    }

    [Fact]
    public void Resolve_WhenBlank_ThenNothing()
    {
        var folder = McpFolder.Resolve("  ", _directory.Path);

        Assert.Null(folder);
    }

    public void Dispose() => _directory.Dispose();
}
