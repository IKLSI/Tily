namespace Tily.Core.Tests.TestSupport;

public sealed class TemporaryDirectory : IDisposable
{
    public const string DefaultPrefix = "tily-tests";

    public TemporaryDirectory(string prefix = DefaultPrefix, string? child = null, bool create = false)
    {
        Root = System.IO.Path.Combine(System.IO.Path.GetTempPath(), $"{prefix}-{Guid.NewGuid():N}");
        Path = child is null ? Root : System.IO.Path.Combine(Root, child);
        if (create)
        {
            Directory.CreateDirectory(Path);
        }
    }

    public string Root { get; }

    public string Path { get; }

    public void Dispose()
    {
        if (Directory.Exists(Root))
        {
            Directory.Delete(Root, true);
        }
    }
}
