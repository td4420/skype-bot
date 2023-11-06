import { PAGE_LENGTH } from '@/utils/const';
import { getApi } from '@/utils/fetchApi';

class BitbucketService {
  /**
   * Method to get all branches not updated for a certain period of time.
   *
   * @param {number} maxDay
   * @returns
   */
  public async getAllBranches(maxDay: number): Promise<Array<any>> {
    const { success, data } = await getApi(`https://api.bitbucket.org/2.0/repositories/mato2026/test-api/refs/branches?pagelen=${PAGE_LENGTH}`);
    if (success) {
      const { values: branches, size } = data;
      const maxPage = parseInt((size / 10).toString()) + 1;
      const maxTime = maxDay * 24 * 60 * 60 * 1000;

      let listBranchInvalid = branches.reduce((invalidBranches, branch) => {
        if (new Date(branch.target.date).getTime() + maxTime <= new Date().getTime()) {
          return [...invalidBranches, branch];
        }

        return [...invalidBranches];
      }, []);

      for (let i = 2; i <= maxPage; i++) {
        const { success, data } = await getApi(
          `https://api.bitbucket.org/2.0/repositories/mato2026/test-api/refs/branches?pagelen=${PAGE_LENGTH}&page=${i}`,
        );
        if (success && data) {
          const { values: pageBranches } = data;
          const invalidBranches = pageBranches.reduce((invalidBranches, branch) => {
            if (new Date(branch.target.date).getTime() + maxTime <= new Date().getTime()) {
              return [...invalidBranches, branch];
            }

            return [...invalidBranches];
          }, []);

          listBranchInvalid = [...listBranchInvalid, ...invalidBranches];
        }
      }

      return listBranchInvalid;
    } else {
      return [];
    }
  }

  /**
   * Method check branch is up to date with development branch
   *
   * @param {string} branchName
   * @param {string} developmentBranch
   * @returns boolean
   */
  public async isUptoDate(branchName: string, developmentBranch: string): Promise<boolean> {
    const { success, data } = await getApi(
      `https://api.bitbucket.org/2.0/repositories/mato2026/test-api/commits/${branchName}?exclude=${developmentBranch}`,
    );

    if (success) {
      return data.values.length == 0;
    }

    return true;
  }

  /**
   * Method get list branch invalid
   *
   * @param {number} maxDay
   * @returns
   */
  public async getAllBranchesInvalid(maxDay: number) {
    const listBranchInvalid = await this.getAllBranches(maxDay);
    const listInvalid = [];
    for (let i = 0; i < listBranchInvalid.length; i++) {
      const isUptoDate = await this.isUptoDate(listBranchInvalid[i].name, 'master');
      if (!isUptoDate) {
        listInvalid.push(listBranchInvalid[i]);
      }
    }

    return listInvalid;
  }

  public getListPR = async (sourceBranch: string): Promise<string[]> => {
    const destinationBranch = 'develop';
    const url = `https://api.bitbucket.org/2.0/repositories/mato2026/test-api/pullrequests?q=source.branch.name="${sourceBranch}"+AND+destination.branch.name="${destinationBranch}"`;
    const { success, data } = await getApi(url);
    if (success) {
      return data.values.map(item => item.links.html.href);
    }
    return [];
  };
}

export default BitbucketService;
