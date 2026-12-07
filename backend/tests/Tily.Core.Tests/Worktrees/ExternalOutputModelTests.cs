using Tily.Core.Worktrees;
using Xunit;

namespace Tily.Core.Tests.Worktrees;

public sealed class ExternalOutputModelTests
{
    private const string Warning = "WARNING: could not change directory";

    [Fact]
    public void Output_WhenErrorStreamHasWarning_ThenKeepsStandardOutputAlone()
    {
        var result = new ExternalOutputModel(0, "1", Warning);

        Assert.Equal("1", result.Output);
    }

    [Fact]
    public void Details_WhenBothStreamsFilled_ThenJoinsOutputAndError()
    {
        var result = new ExternalOutputModel(1, "sortie", Warning);

        Assert.Equal($"sortie\n{Warning}", result.Details);
    }

    [Fact]
    public void Details_WhenOutputEmpty_ThenReturnsErrorOnly()
    {
        var result = new ExternalOutputModel(1, string.Empty, Warning);

        Assert.Equal(Warning, result.Details);
    }
}
