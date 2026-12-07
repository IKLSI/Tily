using Tily.Core.Context;
using Xunit;
using Tily.Core.Tests.TestSupport;

namespace Tily.Core.Tests.Context;

public sealed class PathFallbackTests : IDisposable
{
    private readonly TemporaryDirectory _root = new("tily-fallback");

    [Fact]
    public void NearestExisting_WhenPathExists_ThenReturnsIt()
    {
        Directory.CreateDirectory(_root.Path);

        Assert.Equal(_root.Path, PathFallback.NearestExisting(_root.Path));
    }

    [Fact]
    public void NearestExisting_WhenLeafRemoved_ThenReturnsClosestExistingAncestor()
    {
        var kept = Path.Combine(_root.Path, "projet");
        Directory.CreateDirectory(kept);
        var removed = Path.Combine(kept, "worktrees", "wt-supprime");

        Assert.Equal(kept, PathFallback.NearestExisting(removed));
    }

    [Fact]
    public void NearestExisting_WhenNothingExists_ThenReturnsUserProfile()
    {
        var fallback = PathFallback.NearestExisting("/dossier/inexistant");

        Assert.Equal(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), fallback);
    }

    public void Dispose() => _root.Dispose();
}
