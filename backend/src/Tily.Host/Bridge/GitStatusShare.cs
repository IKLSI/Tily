using System.Diagnostics;
using Tily.Core.Git;

namespace Tily.Host.Bridge;

public sealed record GitStatusReadModel(GitStatusModel Status, long StartedAt);

public sealed class GitStatusShare
{
    private readonly object _gate = new();
    private GitStatusReadModel? _last;

    public GitStatusReadModel Read(Func<GitStatusModel> readStatus, long notBefore)
    {
        lock (_gate)
        {
            if (_last is { } last && last.StartedAt >= notBefore)
            {
                return last;
            }

            var startedAt = Stopwatch.GetTimestamp();
            var read = new GitStatusReadModel(readStatus(), startedAt);
            _last = read;
            return read;
        }
    }

    public GitStatusReadModel Read(GitRepository repository, long notBefore) => Read(() => repository.Status(int.MaxValue), notBefore);
}
