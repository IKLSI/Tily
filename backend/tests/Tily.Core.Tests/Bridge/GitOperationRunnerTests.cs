using Tily.Core.Git;
using Tily.Host.Bridge;
using Xunit;

namespace Tily.Core.Tests.Bridge;

public sealed class GitOperationRunnerTests : IDisposable
{
    private const string HungRepository = "/dépôt-injoignable";
    private const string OtherRepository = "/autre-dépôt";
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(5);

    private readonly ManualResetEventSlim _fetchRelease = new(false);
    private readonly ManualResetEventSlim _fetchStarted = new(false);
    private readonly ManualResetEventSlim _operationAnswered = new(false);
    private readonly GitOperationRunner _runner;

    public GitOperationRunnerTests() => _runner = new GitOperationRunner(Open, _ => _operationAnswered.Set(), _ => { }, _ => { });

    [Fact]
    public void Handle_WhenAutoFetchHangs_ThenUserOperationStillRuns()
    {
        _runner.AutoFetch(HungRepository);
        Assert.True(_fetchStarted.Wait(Timeout, TestContext.Current.CancellationToken));

        _runner.Handle(new BridgeCommandModel { Type = "git.stage", Path = OtherRepository });

        Assert.True(_operationAnswered.Wait(Timeout, TestContext.Current.CancellationToken));
    }

    public void Dispose()
    {
        _fetchRelease.Set();
        _fetchRelease.Dispose();
        _fetchStarted.Dispose();
        _operationAnswered.Dispose();
    }

    private GitRepository Open(string? path)
    {
        if (path == HungRepository)
        {
            _fetchStarted.Set();
            _fetchRelease.Wait(Timeout, TestContext.Current.CancellationToken);
            throw new IOException("Dépôt injoignable.");
        }

        throw new GitCommandException("Dépôt introuvable.", string.Empty);
    }
}
